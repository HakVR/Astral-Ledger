use super::*;
fn quick(x: &V) -> V {
    let input: String = s(&x["expr"])
        .chars()
        .filter(|c| !c.is_whitespace())
        .collect::<String>()
        .replace('−', "-")
        .to_ascii_uppercase();
    let mut chars = input.chars().peekable();
    let mut result = String::new();
    let mut rest = String::new();
    let (mut dice, mut twenties, mut check) = (0, 0, false);
    while let Some(ch) = chars.peek().copied() {
        let mut neg = ch == '-';
        if neg || ch == '+' {
            chars.next();
        }
        let term =
            std::iter::from_fn(|| chars.next_if(|c| !matches!(c, '+' | '-'))).collect::<String>();
        if term.is_empty() {
            return V::Null;
        }
        let mut main = false;
        let part = if matches!(
            term.as_str(),
            "STR" | "DEX" | "CON" | "INT" | "WIS" | "CHA" | "PB" | "LVL" | "LEVEL"
        ) {
            let v = match term.as_str() {
                "PB" => n(&x["pb"]),
                "LVL" | "LEVEL" => n(&x["L"]),
                a => n(&x["m"][a]),
            };
            neg ^= v < 0;
            v.abs().to_string()
        } else if let Some((count, sides)) = term.split_once('D') {
            let c = if count.is_empty() {
                1
            } else {
                count.parse::<u32>().unwrap_or(0)
            };
            let d = sides.parse::<u32>().unwrap_or(0);
            if !(1..=1000).contains(&c) || !(1..=1000000).contains(&d) {
                return V::Null;
            }
            dice += 1;
            if d == 20 {
                twenties += 1;
                main = c == 1 && !neg;
                check |= main;
            }
            term.to_lowercase()
        } else if term.parse::<u32>().is_ok_and(|v| v <= 1_000_000_000) {
            term
        } else {
            return V::Null;
        };
        let sign = if neg {
            "-"
        } else if ch == '+' || ch == '-' {
            "+"
        } else {
            ""
        };
        result.push_str(sign);
        result.push_str(&part);
        if !main {
            rest.push_str(sign);
            rest.push_str(&part)
        }
    }
    if dice == 0 {
        return V::Null;
    }
    json!({"expr":result,"rest":rest,"check":check&&twenties==1})
}
fn encounter(x: &V) -> V {
    let mut th = [0i64; 4];
    let mut levels = vec![];
    for v in arr(&x["levels"]) {
        let l = n(v).clamp(1, 20);
        levels.push(l);
        for (i, t) in th.iter_mut().enumerate() {
            *t += n(&x["table"][(l - 1) as usize][i])
        }
    }
    let mut count = 0;
    let mut raw = 0;
    for m in arr(&x["monsters"]) {
        let c = n(&m["c"]);
        count += c;
        raw += n(&m["xp"]) * c
    }
    let multiplier = match count {
        0 => 0,
        1 => 2,
        2 => 3,
        3..=6 => 4,
        7..=10 => 5,
        11..=14 => 6,
        _ => 8,
    };
    let adj = (raw * multiplier + 1) / 2;
    let mut diff = "Trivial";
    for (i, v) in th.iter().enumerate() {
        if *v > 0 && adj >= *v {
            diff = ["Easy", "Medium", "Hard", "Deadly"][i]
        }
    }
    json!({"th":th,"adj":adj,"diff":diff,"count":count,"raw":raw,"lvls":levels})
}
fn luck(x: &V) -> V {
    let ds: Vec<_> = arr(x)
        .iter()
        .map(n)
        .filter(|v| (1..=20).contains(v))
        .collect();
    let avg = |v: &[i64]| v.iter().sum::<i64>() as f64 / v.len().max(1) as f64;
    let mean = avg(&ds);
    let last = avg(&ds[..10.min(ds.len())]);
    let tier = if ds.len() < 10 {
        ""
    } else if mean >= 12.5 {
        "Blessed"
    } else if mean >= 11.25 {
        "Lucky"
    } else if mean > 9.75 {
        "Average"
    } else if mean > 8.5 {
        "Unlucky"
    } else {
        "Cursed"
    };
    json!({"ds":ds,"avg":mean,"lastAvg":last,"tier":tier,"n":ds.len(),"nat20":ds.iter().filter(|v|**v==20).count(),"nat1":ds.iter().filter(|v|**v==1).count()})
}
fn advancement(x: &V) -> V {
    let mut slots = vec![];
    let mut issues = vec![];
    let rows = arr(&x["rows"]);
    for r in rows {
        let key = s(&r["slot"]);
        let name = s(&r["name"]);
        for l in arr(&r["asi"]) {
            if n(l) <= n(&r["level"]) {
                slots.push(json!({"slot":format!("{key}:{l}"),"label":format!("{name} {l}"),"key":r["key"],"lvl":l}))
            }
        }
        if rows.len() < 2 {
            continue;
        }
        let mut missing = vec![];
        for group in arr(&r["req"]) {
            if !arr(group).iter().any(|a| n(&x["score"][s(a)]) >= 13) {
                missing.push(
                    arr(group)
                        .iter()
                        .map(|a| format!("{} 13", s(a)))
                        .collect::<Vec<_>>()
                        .join(" or "),
                )
            }
        }
        if !missing.is_empty() {
            issues.push(format!(
                "{name} multiclassing needs {}",
                missing.join(" and ")
            ))
        }
    }
    json!({"slots":slots,"issues":issues})
}
pub fn run(op: &str, x: &V) -> V {
    let l = n(&x["level"]);
    let e = n(&x["eff"]);
    let hp = n(&x["hp"]);
    match op {
        "advancement" => advancement(x),
        "quick" => quick(x),
        "encounter" => encounter(x),
        "luck" => luck(x),
        "levelHp" => json!((hp + (n(&x["max"]) - n(&x["before"])).max(0)).min(n(&x["max"]))),
        "level" => {
            let hd = n(&x["hd"]).max(1);
            let average = hd / 2 + 1;
            let roll = match s(&x["mode"]) {
                "roll" if n(&x["roll"]) > 0 => n(&x["roll"]),
                "manual" if x["manual"].is_number() => n(&x["manual"]).clamp(1, hd),
                _ => average,
            };
            let level = l + 1;
            // Each level grants at least 1 HP. Store the difference between the real gains.
            let gain = |v: i64| {
                if x["con"].is_number() {
                    (v + n(&x["con"])).max(1)
                } else {
                    v
                }
            };
            json!({"level":level,"bonus":n(&x["bonus"])+gain(roll)-gain(average),"sub":level>=n(&x["sub"]),"asi":arr(&x["asi"]).iter().any(|a|n(a)==level)})
        }
        "lineage" => {
            let amounts: &[i64] = match s(&x["mode"]) {
                "21" => &[2, 1],
                "111" => &[1, 1, 1],
                "11" => &[1, 1],
                _ => &[2],
            };
            let mut inc = json!({});
            for (a, v) in arr(&x["asi"]).iter().zip(amounts) {
                if yes(a) && inc[s(a)].is_null() {
                    inc[s(a)] = json!(v)
                }
            }
            inc
        }
        "aha" => {
            let cap = (hp + 9) / 10;
            json!({"n":combat::die(4),"mine":if cap>0{cap.min(e*e)}else{e*e},"amount":e*e,"slot":e.min(9)})
        }
        "tempo" => {
            let v = combat::die(n(&x["die"]));
            json!({"n":v,"extra":v+e,"save":v+2*e,"dc":(v+1)/2})
        }
        "mark" => {
            let i = n(&x["index"]).max(0);
            json!(if n(&x["used"]) > i {
                i
            } else {
                i.saturating_add(1)
            })
        }
        "skillCycle" => json!((n(x).clamp(0, 2) + 1) % 3),
        "tempHp" => json!(n(&x["current"]).max(n(&x["grant"])).max(0)),
        "toggleCondition" => {
            let name = &x["name"];
            let current = arr(&x["current"]);
            let adding = !current.contains(name);
            let conditions: Vec<_> = arr(&x["allowed"])
                .iter()
                .filter(|c| {
                    if *c == name {
                        adding
                    } else {
                        current.contains(c)
                    }
                })
                .collect();
            let ends = adding
                && conditions.contains(&name)
                && matches!(
                    s(name),
                    "Incapacitated" | "Paralyzed" | "Petrified" | "Stunned" | "Unconscious"
                );
            json!({"conditions":conditions,"adding":adding,"ends":ends})
        }
        "healingDie" => {
            let spent = n(&x["spent"]).max(0);
            if !x["pool"].is_null() && spent >= n(&x["pool"]) {
                return V::Null;
            }
            let v = combat::die(n(&x["hd"]));
            json!({"roll":v,"gain":(v+n(&x["con"])).max(0),"spent":spent.saturating_add(1)})
        }
        "mishap" => json!(
            yes(&x["on"])
                && !x["mishap"].is_null()
                && if x["mishap"] == "zero" {
                    n(&x["before"]) > 0 && n(&x["after"]) == 0
                } else {
                    n(&x["dmg"]) >= n(&x["mishap"])
                }
        ),
        _ => panic!("unknown operation {op}"),
    }
}
