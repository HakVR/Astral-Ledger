#![recursion_limit = "512"]
use serde_json::{json, Value as V};
mod actions;
mod combat;
mod progression;
mod stats;
fn n(v: &V) -> i64 {
    v.as_f64().unwrap_or(0.) as i64
}
fn s(v: &V) -> &str {
    v.as_str().unwrap_or("")
}
fn arr(v: &V) -> &[V] {
    v.as_array().map(Vec::as_slice).unwrap_or_default()
}
fn yes(v: &V) -> bool {
    v.as_bool().unwrap_or(false) || n(v) != 0 || !s(v).is_empty()
}
fn level(rows: &V, k: &str) -> i64 {
    arr(rows)
        .iter()
        .filter(|r| r["key"] == k)
        .map(|r| n(&r["level"]))
        .sum()
}
fn pb(l: i64) -> i64 {
    ((l + 3) / 4 + 1).clamp(2, 6)
}
fn gcd(mut a: i64, mut b: i64) -> i64 {
    while b != 0 {
        (a, b) = (b, a % b)
    }
    a
}
fn intensity(x: &V) -> V {
    let mk = s(&x["mk"]);
    let simple = matches!(mk, "standard" | "narrativeA");
    let mut terms: Vec<_> = arr(&x["classes"])
        .iter()
        .take(12)
        .enumerate()
        .filter(|(_, c)| n(&c["level"]) > 0)
        .map(|(i, c)| json!({"id":c["id"],"name":c["name"],"level":c["level"],"idx":i}))
        .collect();
    terms.sort_by_key(|c| -n(&c["level"]));
    let (mut total, mut a, mut b) = (0, 0, 1);
    let mut parts = vec![];
    for (i, t) in terms.iter_mut().enumerate() {
        let l = n(&t["level"]);
        total += l;
        let dip = mk == "narrativeB" && i > 0 && l <= n(&x["dipMax"]);
        let d = if simple || dip { 2 } else { 2 * (i as i64 + 1) };
        let scale = d / gcd(b, d);
        b *= scale;
        a = a * scale + l * (b / d);
        t["rank"] = json!(i);
        t["dip"] = json!(dip);
        if !simple {
            t["div"] = json!(d)
        } else {
            t["div"] = V::Null
        }
        parts.push(if simple {
            l.to_string()
        } else {
            format!("({l} / {d})")
        });
    }
    let g = gcd(a, b);
    a /= g;
    b /= g;
    let rem = a % b;
    let formula = if simple {
        if parts.len() > 1 {
            format!("({}) / 2", parts.join(" + "))
        } else {
            format!("{total} / 2")
        }
    } else if parts.is_empty() {
        "0".into()
    } else {
        parts.join(" + ")
    };
    json!({"mk":mk,"total":total,"terms":terms,"value":{"n":a,"d":b},"formula":formula,"floor":a/b,"rem":rem,"eligible":rem!=0&&4*(b-rem)<=b})
}
fn run(op: &str, x: &V) -> V {
    match op {
        "intensity" => intensity(x),
        "stats" => stats::derive(x),
        "spell" => stats::spell(x),
        "asi" => stats::asi(x),
        "pb" => json!(pb(n(x))),
        "mod" => json!((n(x) - 10).div_euclid(2)),
        _ => combat::run(op, x),
    }
}
// One synchronous call at a time. JS copies the result before the next call.
thread_local! {static BUFFER:std::cell::RefCell<Vec<u8>>=Default::default();}
#[no_mangle]
pub extern "C" fn input(len: usize) -> *mut u8 {
    BUFFER.with(|b| {
        let mut b = b.borrow_mut();
        b.resize(len, 0);
        b.as_mut_ptr()
    })
}
#[no_mangle]
pub extern "C" fn evaluate() -> usize {
    BUFFER.with(|b| {
        let mut b = b.borrow_mut();
        let req: V = serde_json::from_slice(&b).unwrap();
        let result = run(s(&req[0]), &req[1]);
        b.clear();
        serde_json::to_writer(&mut *b, &result).unwrap();
        b.len()
    })
}
#[no_mangle]
pub extern "C" fn output() -> *const u8 {
    BUFFER.with(|b| b.borrow().as_ptr())
}
