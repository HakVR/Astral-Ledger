use super::*;
#[cfg(target_arch = "wasm32")]
#[link(wasm_import_module = "env")]
extern "C" {
    fn random() -> f64;
}
pub fn die(sides: i64) -> i64 {
    #[cfg(target_arch = "wasm32")]
    let roll = unsafe { random() };
    #[cfg(not(target_arch = "wasm32"))]
    let roll = {
        use std::hash::{BuildHasher, RandomState};
        (RandomState::new().hash_one(sides) >> 11) as f64 / 9007199254740992.0
    };
    1 + (roll * sides as f64) as i64
}
fn roll(expr: &str, critical: bool) -> V {
    let clean = expr.replace('−', "-").to_ascii_lowercase();
    let mut it = clean.chars().filter(|c| !c.is_whitespace()).peekable();
    let mut parts = vec![];
    let mut total = 0i64;
    while let Some(&c) = it.peek() {
        if !matches!(c, '+' | '-' | '0'..='9' | 'd') {
            it.next();
            continue;
        }
        let sign = if c == '-' { -1 } else { 1 };
        if matches!(c, '+' | '-') {
            it.next();
        }
        let first: String = digits(&mut it);
        if it.peek() == Some(&'d') {
            it.next();
            let sides = digits(&mut it).parse::<i64>().unwrap_or(0);
            if sides > 0 && sides <= 1_000_000 {
                // Cap what was typed at 1000 dice. A critical may double that.
                let count = first.parse::<usize>().unwrap_or(1).min(1000)
                    * if critical { 2 } else { 1 };
                if count == 0 {
                    continue;
                }
                let mut show = vec![];
                for i in 0..count {
                    let v = die(sides);
                    total += sign * v;
                    if i < 20 {
                        show.push(v.to_string())
                    }
                }
                if count > 20 {
                    show.push(format!("… {} more", count - 20))
                }
                parts.push(format!(
                    "{}{count}d{sides} ({})",
                    if sign < 0 { "−" } else { "" },
                    show.join(", ")
                ));
                continue;
            }
        }
        if let Ok(v) = first.parse::<i64>() {
            if v <= 1_000_000_000 {
                total += sign * v;
                parts.push(format!("{} {v}", if sign < 0 { "−" } else { "+" }))
            }
        }
    }
    json!({"total":total,"detail":parts.join(" ").trim_start_matches("+ ")})
}
fn digits<I: Iterator<Item = char>>(it: &mut std::iter::Peekable<I>) -> String {
    let mut t = String::new();
    while it.peek().is_some_and(char::is_ascii_digit) {
        t.push(it.next().unwrap())
    }
    t
}
// Macros arrive with ability and proficiency tokens already resolved by quick().
fn advanced_roll(x: &V) -> Option<V> {
    let expr = s(&x["expr"]);
    let faces = s(&x["reroll"]).trim();
    if expr.len() > 512 || faces.len() > 256 {
        return None;
    }
    let mut reroll = Vec::new();
    if !faces.is_empty() {
        for face in faces.split(',') {
            let value = face.trim().parse::<i64>().ok()?;
            if !(1..=1_000_000).contains(&value) {
                return None;
            }
            reroll.push(value);
        }
    }
    let explode = yes(&x["explode"]);
    let critical = yes(&x["crit"]);
    let maximize = critical && x["critRule"] == "max";
    let twice = critical && x["critRule"] == "total";
    let extra = critical && !maximize && !twice;
    let clean = expr.replace('−', "-").to_ascii_lowercase();
    let mut it = clean.chars().filter(|c| !c.is_whitespace()).peekable();
    let mut total = 0i64;
    let mut parts = vec![];
    let mut budget = 10_000usize;
    let mut capped = false;
    while let Some(ch) = it.peek().copied() {
        if matches!(ch, '-' | '+') {
            it.next();
        } else if !parts.is_empty() {
            return None;
        }
        let (sign, prefix) = if ch == '-' {
            (-1, "−")
        } else {
            (1, if parts.is_empty() { "" } else { "+ " })
        };
        let first = digits(&mut it);
        if it.next_if_eq(&'d').is_none() {
            let flat = first.parse::<i64>().ok()?;
            if flat > 1_000_000_000 {
                return None;
            }
            total += sign * flat;
            parts.push(format!("{prefix}{flat}"));
            continue;
        }
        let sides = digits(&mut it).parse::<i64>().ok()?;
        let base = if first.is_empty() {
            1
        } else {
            first.parse::<i64>().ok()?
        };
        if !(1..=1_000_000).contains(&sides) || !(1..=1000).contains(&base) {
            return None;
        }
        let count = if extra { base * 2 } else { base };
        budget = budget.checked_sub(count as usize)?;
        let mut shown = vec![];
        for idx in 0..count {
            let mut chain = vec![];
            for step in 0..=20 {
                let original = die(sides);
                let retry = reroll.contains(&original);
                let kept = if retry { die(sides) } else { original };
                total += sign * kept;
                if idx < 20 {
                    chain.push(if retry {
                        format!("{original}→{kept}")
                    } else {
                        kept.to_string()
                    });
                }
                if !explode || kept != sides || sides == 1 {
                    break;
                }
                if step == 20 {
                    capped = true;
                }
            }
            if idx < 20 {
                shown.push(chain.join("! + "));
            }
        }
        if count > 20 {
            shown.push(format!("… {} more", count - 20));
        }
        parts.push(format!("{prefix}{count}d{sides} ({})", shown.join(", ")));
        if maximize {
            total += sign * base * sides;
            parts.push(format!(
                "{} {} max",
                if sign < 0 { "−" } else { "+" },
                base * sides
            ));
        }
    }
    if parts.is_empty() {
        return None;
    }
    let mut detail = parts.join(" ");
    if twice {
        total *= 2;
        detail = format!("({detail}) × 2");
    }
    if capped {
        detail.push_str(" (explosion limit reached)");
    }
    Some(json!({"total":total,"detail":detail}))
}

fn impact(x: &V) -> V {
    let raw = n(&x["amount"]).max(0);
    let amount = match s(&x["defense"]) {
        "resist" => raw / 2,
        "immune" => 0,
        "vulnerable" => raw.saturating_mul(2),
        _ => raw,
    };
    let hp = n(&x["hp"]).max(0);
    let temp = n(&x["temp"]).max(0);
    let max = n(&x["max"]);
    let used = temp.min(amount);
    let lost = hp.min(amount - used);
    let overflow = amount - used - lost;
    json!({"amount":amount,"fromTemp":used,"hpTemp":temp-used,"hpCur":hp-lost,
           "lost":lost,"overflow":overflow,"massive":max>0 && overflow>=max})
}

fn rest(x: &V) -> V {
    let long = x["kind"] == "long";
    let l = n(&x["L"]);
    let e = n(&x["eff"]);
    let mut r = x["res"].clone();
    let mut c = x["cres"].clone();
    if !r.is_object() {
        r = json!({})
    }
    if !c.is_object() {
        c = json!({})
    }
    for k in [
        "amber", "lux", "captive", "crystal", "worldrem", "clarion", "disguise", "eword",
    ] {
        r.as_object_mut().unwrap().remove(k);
    }
    for k in ["focus", "preempt", "blade", "ruin", "hunger", "gulp"] {
        r[k] = json!(0)
    }
    if long {
        for k in "endure damocles arbiter starcall castle immolate interrupt slash surge stock chorus undying annihil way onward resonate bite consume devour horizon".split_whitespace(){r.as_object_mut().unwrap().remove(k);}
    }
    if x["path"] == "Erudition" && e > 0 {
        r["nodes"] = json!((l + e).min(r["nodes"].as_i64().unwrap_or(l) + l))
    }
    for row in arr(&x["resources"]) {
        if long || row["rest"] == "short" {
            c.as_object_mut().unwrap().remove(s(&row["k"]));
        }
    }
    let mut out = json!({"res":r,"cres":c,"taste":"","pactUsed":0});
    if long {
        let mut hd = x["hdSpent"].clone();
        let mut regain = (l / 2).max(1);
        if let Some(map) = hd.as_object_mut() {
            let mut keys: Vec<_> = map.keys().cloned().collect();
            keys.sort_by_key(|k| std::cmp::Reverse(k.parse::<u32>().unwrap_or(0)));
            for k in keys {
                let used = n(&map[&k]);
                let back = regain.min(used);
                regain -= back;
                map[&k] = json!(used - back)
            }
        }
        let patch = json!({"hpCur":null,"hpTemp":0,"slotsUsed":{},"deathS":0,"deathF":0,"conc":null,"hdSpent":hd,"exhaustion":(n(&x["exhaustion"])-1).max(0)});
        out.as_object_mut()
            .unwrap()
            .extend(patch.as_object().unwrap().clone());
    }
    out
}
fn resource(x: &V) -> V {
    let k = s(&x["k"]);
    let l = n(&x["l"]);
    let cha = n(&x["cha"]);
    let cap = match k {
        "rage" => match l {
            1..=2 => 2,
            3..=5 => 3,
            6..=11 => 4,
            12..=16 => 5,
            17..=19 => 6,
            _ => 0,
        },
        "binsp" => cha.max(1),
        "cdiv" => {
            if l >= 18 {
                3
            } else if l >= 6 {
                2
            } else {
                1
            }
        }
        "wild" => 2,
        "surge" => {
            if l >= 17 {
                2
            } else {
                1
            }
        }
        "indom" => {
            if l >= 17 {
                3
            } else if l >= 13 {
                2
            } else {
                1
            }
        }
        "ki" | "sorc" => l,
        "loh" => l * 5,
        "dsense" => 1 + cha.max(0),
        _ => 1,
    };
    let short = matches!(
        k,
        "cdiv" | "wild" | "wind" | "surge" | "ki" | "pcdiv" | "luck"
    ) || k == "binsp" && l >= 5;
    json!({"max":cap,"cur":(cap-n(&x["used"])).max(0),"rest":if short{"short"}else{"long"}})
}
fn weapon(x: &V) -> V {
    let w = &x["w"];
    let rows = &x["rows"];
    let name = s(&w[0]);
    let txt = s(&x["txt"]).to_lowercase();
    let simple = w[1] == "s";
    let ranged = w[2] == "r";
    let props = s(&w[5]);
    let two = props.contains("two-handed");
    let prof = if !txt.trim().is_empty() {
        simple && txt.contains("simple")
            || w[1] == "m" && txt.contains("martial")
            || txt.contains(&name.to_lowercase())
    } else {
        arr(rows).iter().any(|r| match s(&r["key"]) {
            "barbarian" | "fighter" | "paladin" | "ranger" | "blood hunter" => true,
            "bard" | "rogue" => {
                simple
                    || matches!(
                        name,
                        "Hand crossbow" | "Longsword" | "Rapier" | "Shortsword"
                    )
            }
            "monk" => simple || name == "Shortsword",
            "cleric" | "warlock" | "artificer" => simple,
            "druid" => matches!(
                name,
                "Club"
                    | "Dagger"
                    | "Dart"
                    | "Javelin"
                    | "Mace"
                    | "Quarterstaff"
                    | "Scimitar"
                    | "Sickle"
                    | "Sling"
                    | "Spear"
            ),
            "wizard" | "sorcerer" => matches!(
                name,
                "Dagger" | "Dart" | "Sling" | "Quarterstaff" | "Light crossbow"
            ),
            _ => false,
        })
    };
    let monk = level(rows, "monk") > 0
        && (simple && w[2] == "m" && !two && !props.contains("heavy") || name == "Shortsword");
    let st = n(&x["m"]["STR"]);
    let dx = n(&x["m"]["DEX"]);
    let stat = if monk || props.contains("finesse") {
        st.max(dx)
    } else if ranged {
        dx
    } else {
        st
    };
    let style = |v: &str| {
        ["styleF", "styleP", "styleR"]
            .iter()
            .any(|k| x["styles"][*k] == v)
    };
    let base = stat + n(&x["mb"]);
    let hit =
        base + if prof { n(&x["pb"]) } else { 0 } + if ranged && style("Archery") { 2 } else { 0 };
    let dm = base
        + if !ranged && !two && style("Dueling") {
            2
        } else {
            0
        };
    let dmg = if w[3] == "0" {
        "No damage".into()
    } else {
        format!(
            "{}{} {}",
            s(&w[3]),
            if dm == 0 {
                String::new()
            } else {
                format!(" {} {}", if dm > 0 { "+" } else { "−" }, dm.abs())
            },
            s(&w[4])
        )
        .trim()
        .to_string()
    };
    json!({"hit":format!("{hit:+}").replace('-', "−"),"dmg":dmg,"prof":prof})
}
pub fn run(op: &str, x: &V) -> V {
    let e = n(&x["eff"]);
    let m = n(&x["mod"]);
    let p = n(&x["pb"]);
    let hp = n(&x["hp"]);
    let temp = n(&x["temp"]);
    let amount = n(&x["amount"]);
    match op {
        "roll" => roll(s(x), false),
        "advancedRoll" => advanced_roll(x).unwrap_or_else(
            || json!({"total":0,"detail":"","error":"Invalid dice formula or reroll faces"}),
        ),
        "impact" => impact(x),
        "damageRoll" => {
            let mut result = roll(s(&x["expr"]), yes(&x["crit"]));
            result["total"] = json!(n(&result["total"]).max(0));
            result
        }
        "concentration" => {
            let current = s(&x["current"]);
            let next = s(&x["next"]);
            json!(if current.is_empty() {
                "start"
            } else if current.eq_ignore_ascii_case(next) {
                "same"
            } else {
                "switch"
            })
        }
        "pathCost" => path_cost(x),
        "rest" => rest(x),
        "resource" => resource(x),
        "weapon" => weapon(x),
        "d20" => {
            let a = die(20);
            let b = die(20);
            let d = match s(&x["mode"]) {
                "adv" => a.max(b),
                "dis" => a.min(b),
                _ => a,
            };
            let ex = if x["rules"] == "2024" {
                2 * n(&x["ex"])
            } else {
                0
            };
            let total = d + m - ex;
            let mut roll = json!({"a":a,"b2":b,"die":d,"ex":ex,"eff":m-ex,"total":total,"nat":match d{1=>"fumble",20=>"crit",_=>""}});
            if let Some(dc) = x["dc"].as_i64() {
                roll["kept"] = json!(total >= dc);
            }
            roll
        }
        "mem" => {
            json!({"ab":x["ab"],"mod":m,"pb":p,"int2":2*e,"cus":x["cus"],"total":m+p+2*e+n(&x["cus"])})
        }
        "way" => json!(e + m.max(0)),
        "chorus" => json!((e + m).max(1)),
        "maw" => {
            let mut ab = "STR";
            for a in ["DEX", s(&x["sa"])] {
                if !a.is_empty() && n(&x["m"][a]) > n(&x["m"][ab]) {
                    ab = a
                }
            }
            let v = n(&x["m"][ab]);
            json!({"ab":ab,"mod":v,"hit":p+v,"die":if e>=5{12}else if e>=3{10}else{8}})
        }
        "damage" => {
            let used = temp.min(amount);
            let lost = (amount - used).min((hp - n(&x["floor"])).max(0));
            json!({"fromTemp":used,"lost":lost,"hpCur":hp-lost,"hpTemp":temp-used})
        }
        "heal" => {
            let cur = (hp.max(0) + amount).min(n(&x["max"]));
            if cur > 0 {
                json!({"hpCur":cur,"deathS":0,"deathF":0})
            } else {
                json!({"hpCur":cur})
            }
        }
        "blade" => {
            json!({"blade":n(&x["left"])-1,"focus":n(&x["focus"])+1,"thp":amount/2,"hpTemp":temp.max(amount/2)})
        }
        "dark" => {
            let r = n(&x["race"]);
            let v = if yes(&x["suit"]) { r / 10 * 5 } else { r };
            json!({"r":v,"ft":v.max(n(&x["cls"]))})
        }
        "coins" => {
            let mut coins = x["coins"].clone();
            let rates = &x["rates"];
            let from = s(&x["from"]);
            let to = s(&x["to"]);
            if from.is_empty() {
                return json!(["cp", "sp", "ep", "gp", "pp"]
                    .iter()
                    .map(|k| n(&coins[*k]) * n(&rates[*k]))
                    .sum::<i64>());
            }
            let mut val = amount * n(&rates[from]);
            let got = val / n(&rates[to]);
            val %= n(&rates[to]);
            coins[from] = json!(n(&coins[from]) - amount);
            coins[to] = json!(n(&coins[to]) + got);
            let mut change = vec![];
            for k in ["pp", "gp", "sp", "cp"] {
                let z = val / n(&rates[k]);
                if z > 0 {
                    coins[k] = json!(n(&coins[k]) + z);
                    val %= n(&rates[k]);
                    change.push(format!("{z} {k}"))
                }
            }
            json!({"coins":coins,"got":got,"change":change})
        }
        _ => actions::run(op, x),
    }
}

// A power can draw from more than one pool. Validate the whole cost before any state changes.
fn path_cost(x: &V) -> V {
    let action = s(&x["action"]);
    let pool = &x["pool"];
    let eff = n(&x["eff"]);
    let level = n(&x["level"]);
    let mut res = json!({});
    let mut patch = json!({});
    let costs: &[(&str, i64)] = match action {
        "amberOath" | "amberFortress" | "bastion" => &[("amber", 1)],
        "ireAmber" | "encase" => &[("amber", 3)],
        "encaseKeep" => &[("amber", 2)],
        "chorusGive" | "dissonance" => &[("chorus", 1)],
        "spite" => &[("ruin", 1)],
        "scorched" => &[("ruin", 2)],
        "markResolve" | "markGuide" | "charge" | "duet" | "fateLink" | "talk" => &[("way", 1)],
        "onward" => &[("way", 1), ("onward", 1)],
        "resonate" => &[("way", 2), ("resonate", 1)],
        "bite" => &[("bite", 1)],
        "consume" => &[("consume", 1)],
        "comedicUse" => &[("comedic", 1)],
        "devour" => {
            res["gulp"] = json!(1);
            &[("devour", 1)]
        }
        "horizon" => {
            res["hunger"] = json!(5);
            &[("horizon", 1)]
        }
        "bloodRuin" | "breakerHit" => {
            res["ruin"] = json!((n(&pool["ruin"]) + 1).min(eff + 2));
            patch["damage"] = json!(if action == "bloodRuin" {
                eff * 2
            } else {
                eff * level
            });
            &[]
        }
        "embers" => {
            patch["heal"] = json!(level + eff);
            &[]
        }
        "singularity" => {
            patch["heal"] = json!(eff);
            &[]
        }
        "preemptUse" => {
            res["focus"] = json!(n(&pool["preempt"]) + n(&pool["focus"]));
            res["preempt"] = json!(0);
            &[]
        }
        _ => return V::Null,
    };
    for &(key, amount) in costs {
        let available = n(&pool[key]);
        if available < amount {
            return json!({"blocked":true});
        }
        res[key] = json!(available - amount);
    }
    patch["res"] = res;
    patch
}
