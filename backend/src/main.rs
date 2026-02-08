use actix_web::{web, App, HttpServer};
use dotenv::dotenv;
use std::env;
use sqlx::postgres::PgPoolOptions;
use actix_cors::Cors;
use actix_files::Files; // 👈 Import
use std::fs; // 👈 Import

mod models;
mod handlers;
mod routes;

pub struct AppState {
    db: sqlx::PgPool,
}

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    dotenv().ok();
    
    // 👇 Server start hote hi 'uploads' folder banao
    fs::create_dir_all("./uploads")?;

    let database_url = env::var("DATABASE_URL").expect("DATABASE_URL must be set");
    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&database_url)
        .await
        .expect("Failed to connect to Postgres");

    println!("🚀 Server running at http://127.0.0.1:8080");

    HttpServer::new(move || {
        let cors = Cors::permissive();
        
        App::new()
            .wrap(cors)
            .app_data(web::Data::new(AppState { db: pool.clone() }))
            .configure(routes::config)
            // 👇 YEH LINE ZAROORI HAI: Taake browser images khol sake
            .service(Files::new("/uploads", "./uploads").show_files_listing())
    })
    .bind(("127.0.0.1", 8080))?
    .run()
    .await
}