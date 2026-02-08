use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use chrono::NaiveDateTime;

#[derive(Debug, Serialize, FromRow)]
pub struct Product {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub price: i32,
    pub stock: i32,
    // 👇 New Fields
    pub image: Option<String>,
    pub pdf: Option<String>,
    pub created_at: Option<NaiveDateTime>,
}
// Note: ProductSchema ab use nahi hoga create ke liye kyunki hum Multipart use karenge