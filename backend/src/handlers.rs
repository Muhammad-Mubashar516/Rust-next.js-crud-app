use actix_web::{web, HttpResponse, Responder, Error};
use actix_multipart::Multipart;
use futures_util::TryStreamExt as _;
use crate::{AppState, models::Product};
use sqlx;
use uuid::Uuid;
use std::io::Write;
use std::fs;

// --- HELPER: FILE SAVE FUNCTION ---
async fn save_file(mut field: actix_multipart::Field) -> Result<String, Error> {
    let content_type = field.content_disposition();
    let filename = content_type.get_filename().unwrap_or("unknown");
    let unique_name = format!("{}-{}", Uuid::new_v4(), filename);
    let filepath = format!("./uploads/{}", unique_name);

    // File Create
    let mut f = web::block(|| fs::File::create(filepath)).await??;

    // Write Chunks
    while let Some(chunk) = field.try_next().await? {
        f = web::block(move || f.write_all(&chunk).map(|_| f)).await??;
    }

    Ok(format!("/uploads/{}", unique_name))
}

// ==========================================
// 1. CREATE PRODUCT (POST) - WITH FILES
// ==========================================
pub async fn create_product(
    data: web::Data<AppState>,
    mut payload: Multipart,
) -> impl Responder {
    let mut name = String::new();
    let mut description = String::new();
    let mut price = 0;
    let mut stock = 0;
    let mut image_url: Option<String> = None;
    let mut pdf_url: Option<String> = None;

    while let Ok(Some(mut field)) = payload.try_next().await {
        // 👇 FIX HERE: .to_string() lagaya taake borrow issue khatam ho
        let field_name = field.content_disposition()
                              .get_name()
                              .unwrap_or("")
                              .to_string(); 

        // Ab hum field ko use kar sakte hain kyunki naam copy ho chuka hai
        if field_name == "image" {
            if let Ok(path) = save_file(field).await { image_url = Some(path); }
        } 
        else if field_name == "pdf" {
            if let Ok(path) = save_file(field).await { pdf_url = Some(path); }
        } 
        else {
            // Text data read karo
            let mut value_bytes = Vec::new();
            while let Some(chunk) = field.try_next().await.unwrap() {
                value_bytes.extend_from_slice(&chunk);
            }
            let value = String::from_utf8(value_bytes).unwrap_or_default();

            // .as_str() use karein match karne ke liye
            match field_name.as_str() {
                "name" => name = value,
                "description" => description = value,
                "price" => price = value.parse().unwrap_or(0),
                "stock" => stock = value.parse().unwrap_or(0),
                _ => {}
            }
        }
    }

    let result = sqlx::query_as!(
        Product,
        "INSERT INTO products (name, description, price, stock, image, pdf) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
        name, description, price, stock, image_url, pdf_url
    )
    .fetch_one(&data.db)
    .await;

    match result {
        Ok(product) => HttpResponse::Ok().json(serde_json::json!({"status": "success", "product": product})),
        Err(e) => HttpResponse::InternalServerError().json(format!("Error: {}", e)),
    }
}

// ==========================================
// 2. GET ALL PRODUCTS (GET)
// ==========================================
pub async fn get_products(data: web::Data<AppState>) -> impl Responder {
    let result = sqlx::query_as!(Product, "SELECT * FROM products ORDER BY id DESC")
        .fetch_all(&data.db)
        .await;

    match result {
        Ok(products) => HttpResponse::Ok().json(serde_json::json!({
            "status": "success",
            "products": products
        })),
        Err(_) => HttpResponse::InternalServerError().json("Error fetching products"),
    }
}

// ==========================================
// 3. GET SINGLE PRODUCT (GET by ID)
// ==========================================
pub async fn get_product_by_id(
    path: web::Path<i32>,
    data: web::Data<AppState>
) -> impl Responder {
    let id = path.into_inner();
    let result = sqlx::query_as!(Product, "SELECT * FROM products WHERE id = $1", id)
        .fetch_optional(&data.db)
        .await;

    match result {
        Ok(Some(product)) => HttpResponse::Ok().json(product),
        Ok(None) => HttpResponse::NotFound().json("Product not found"),
        Err(_) => HttpResponse::InternalServerError().json("Error"),
    }
}

// ==========================================
// 4. DELETE PRODUCT (DELETE)
// ==========================================
pub async fn delete_product(
    path: web::Path<i32>,
    data: web::Data<AppState>
) -> impl Responder {
    let id = path.into_inner();
    let result = sqlx::query!("DELETE FROM products WHERE id = $1", id)
        .execute(&data.db)
        .await;

    match result {
        Ok(_) => HttpResponse::Ok().json("Product Deleted"),
        Err(e) => HttpResponse::InternalServerError().json(format!("Error: {}", e)),
    }
}
// ==========================================
// 5. UPDATE PRODUCT (PUT) - SMART UPDATE
// ==========================================
pub async fn update_product(
    path: web::Path<i32>,
    data: web::Data<AppState>,
    mut payload: Multipart,
) -> impl Responder {
    let id = path.into_inner();
    
    // Default values (Empty)
    let mut name = String::new();
    let mut description = String::new();
    let mut price = 0;
    let mut stock = 0;
    // Files (Option)
    let mut image_url: Option<String> = None;
    let mut pdf_url: Option<String> = None;

    // Form Data Loop
    while let Ok(Some(mut field)) = payload.try_next().await {
        let content_disposition = field.content_disposition();
        let field_name = content_disposition.get_name().unwrap_or("").to_string(); // to_string() zaroori hai

        if field_name == "image" {
            // Agar nayi file aayi hai tabhi save karo
            if let Ok(path) = save_file(field).await { image_url = Some(path); }
        } 
        else if field_name == "pdf" {
            if let Ok(path) = save_file(field).await { pdf_url = Some(path); }
        } 
        else {
            let mut value_bytes = Vec::new();
            while let Some(chunk) = field.try_next().await.unwrap() { 
                value_bytes.extend_from_slice(&chunk); 
            }
            let value = String::from_utf8(value_bytes).unwrap_or_default();

            match field_name.as_str() {
                "name" => name = value,
                "description" => description = value,
                // Parse int, agar fail ho to 0 (Frontend se hamesha valid bhejna chahiye)
                "price" => price = value.parse().unwrap_or(0), 
                "stock" => stock = value.parse().unwrap_or(0),
                _ => {}
            }
        }
    }

    // SQL Query (Magic Here: COALESCE)
    // Files ke liye: Agar naya path (image_url) NULL hai, to purana (image) column use karo.
    let result = sqlx::query_as!(
        Product,
        "UPDATE products SET 
            name = $1, 
            description = $2, 
            price = $3, 
            stock = $4, 
            image = COALESCE($5, image), 
            pdf = COALESCE($6, pdf) 
         WHERE id = $7 RETURNING *",
        name, description, price, stock, image_url, pdf_url, id
    )
    .fetch_optional(&data.db)
    .await;

    match result {
        Ok(Some(product)) => HttpResponse::Ok().json(serde_json::json!({"status": "updated", "product": product})),
        Ok(None) => HttpResponse::NotFound().json("Not Found"),
        Err(e) => HttpResponse::InternalServerError().json(format!("Error: {}", e)),
    }
}