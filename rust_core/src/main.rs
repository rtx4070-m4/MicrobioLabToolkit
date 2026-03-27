// MicroLab Rust Core — Entry point
// Delegates to lib.rs demo output
fn main() {
    println!("=== MicroLab Rust Core Engine ===");
    println!("Run `cargo test` to execute unit tests.");
    println!("Import microlab_core as a library for use in other Rust projects.");
    
    // Quick demo
    use std::f64::consts::LN_2;
    let mu = (8000_f64.ln() - 1000_f64.ln()) / 3.0;
    let td = LN_2 / mu;
    println!("\nDemo: E. coli growth (N1=1000, N2=8000, t=3h)");
    println!("  Growth rate μ = {:.4} h⁻¹", mu);
    println!("  Doubling time = {:.2} h = {:.0} min", td, td * 60.0);
}
