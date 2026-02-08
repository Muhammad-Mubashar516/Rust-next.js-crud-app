use actix_web::web;
use crate::handlers;

pub fn config(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::scope("/api")
            // Create & Read All
            .route("/products", web::post().to(handlers::create_product))
            .route("/products", web::get().to(handlers::get_products))
            
            // Read One, Update, Delete (ID required)
            .route("/products/{id}", web::get().to(handlers::get_product_by_id))
            .route("/products/{id}", web::put().to(handlers::update_product))
            .route("/products/{id}", web::delete().to(handlers::delete_product))
    );
}