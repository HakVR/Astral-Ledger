fn main() {
 let arg=std::env::args().find(|s|s.ends_with("resource.rc")).unwrap();
 let rc=std::fs::read_to_string(arg).unwrap();
 assert!(!rc.lines().any(|l| l.starts_with('#') && !l.starts_with("#pragma")));
 print!("{}",rc);
}
