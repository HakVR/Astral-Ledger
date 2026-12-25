use super::*;
const AB: [&str; 6] = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];
pub fn asi(x: &V) -> V {
    let mut inc = json!({});
    for p in arr(&x["picks"]) {
        if !arr(&x["slots"]).iter().any(|a| a["slot"] == p["slot"]) {
            continue;
        }
        let mut add = |k: &str, v: i64| {
            let a = s(&p[k]);
            if AB.contains(&a) {
                inc[a] = json!(n(&inc[a]) + v)
            }
        };
        if p["kind"] == "feat" {
            add("featAb", 1)
        } else if p["mode"] == "2" {
            add("a1", 2)
        } else {
            add("a1", 1);
            if p["a1"] != p["a2"] {
                add("a2", 1)
            }
        }
    }
    inc
}
pub fn spell(x: &V) -> V {
    let mut casters = vec![];
    let mut pact = V::Null;
    let mut levels = vec![];
    for r in arr(&x["rows"]) {
        let c = &r["class"];
        let l = n(&r["level"]);
        let mut t = s(&c["cast"]);
        let mut ab = s(&c["ab"]);
        let mut name = s(&c["name"]).to_string();
        if t.is_empty() {
            if !yes(&c["third"]) || r["sub"] != c["third"] || l < n(&c["subLevel"]) {
                continue;
            }
            t = "third";
            ab = "INT";
            name += &format!(" ({})", s(&r["sub"]))
        }
        let m = n(&x["m"][ab]);
        let atk = m + n(&x["pb"]);
        let mut row = r.clone();
        row.as_object_mut().unwrap().remove("class");
        casters.push(json!({"r":row,"t":t,"ab":ab,"name":name,"mod":m,"dc":8+atk,"atk":atk}));
        if t == "pact" {
            if pact.is_null() {
                pact = x["pact"][(l.clamp(1, 20) - 1) as usize].clone()
            }
        } else {
            levels.push((l, t))
        }
    }
    let solo = levels.len() == 1;
    let lvl: i64 = levels
        .into_iter()
        .map(|(l, t)| match t {
            "full" => l,
            "halfup" => (l + 1) / 2,
            "half" if solo && l >= 2 => (l + 1) / 2,
            "half" => l / 2,
            _ if solo && l >= 3 => (l + 2) / 3,
            _ => l / 3,
        })
        .sum();
    let slots = if lvl > 0 {
        x["slots"][(lvl.min(20) - 1) as usize].clone()
    } else {
        json!([])
    };
    json!({"casters":casters,"casterLevel":lvl,"slots":slots,"pact":pact})
}
pub fn derive(x: &V) -> V {
    let b = &x["build"];
    let rows = &x["rows"];
    let lv = |k: &str| level(rows, k);
    let l = n(&x["L"]);
    let ov = &b["ovr"];
    let over = |k: &str, v: i64| if ov[k].is_number() { n(&ov[k]) } else { v };
    let p = over("pb", pb(l));
    let items = arr(&x["effects"]);
    let mut score = json!({});
    let mut mods = json!({});
    for a in AB {
        let mut z = (n(&b["base"][a]) + n(&b["bonus"][a])).clamp(1, 30);
        z = z.max((z + n(&x["inc"][a])).min(20));
        // Item bonuses, then the class bonus, then items that set a minimum score.
        // Inventory order never matters and a Belt of Giant Strength keeps its full score.
        for f in items {
            z = z.max((z + n(&f["inc"][a])).min(20))
        }
        if lv("barbarian") >= 20 && matches!(a, "STR" | "CON") {
            z = z.max((z + 4).min(24))
        }
        for f in items {
            z = z.max(n(&f["set"][a]))
        }
        score[a] = json!(z);
        mods[a] = json!((z - 10).div_euclid(2));
    }
    let m = |a: &str| n(&mods[a]);
    let dex = m("DEX");
    let st = n(&score["STR"]);
    let mut pool = std::collections::BTreeMap::<i64, i64>::new();
    let (mut dice, mut dragon) = (0, 0);
    let (mut average_twice, mut possible) = (0, 0);
    // HP from hit dice and Constitution. Every level grants at least 1.
    let (mut gained, con_mod) = (0, m("CON"));
    let mut hit_sources = Vec::new();
    for r in arr(rows) {
        let hd = n(&r["hd"]);
        let count = n(&r["level"]);
        *pool.entry(hd).or_default() += count;
        let first = if r["start"] == true && count > 0 {
            1
        } else {
            0
        };
        let fixed = first * hd + (count - first) * (hd / 2 + 1);
        dice += fixed;
        gained += first * (hd + con_mod).max(1) + (count - first) * (hd / 2 + 1 + con_mod).max(1);
        possible += count * (hd + con_mod).max(1);
        average_twice += first * (2 * (hd + con_mod)).max(2)
            + (count - first) * (hd + 1 + 2 * con_mod).max(2);
        hit_sources.push(json!({"i":r["i"],"count":count,"hd":hd,"fixed":fixed,"first":first}));
        if r["key"] == "sorcerer" && r["sub"] == "Draconic Bloodline" {
            dragon += count
        }
    }
    let hit = pool
        .iter()
        .rev()
        .map(|(d, c)| format!("{c}d{d}"))
        .collect::<Vec<_>>()
        .join(" + ");
    let con = con_mod * l;
    let tough = n(&x["tough"]) * l;
    let feat_hp = if yes(&x["toughFeat"]) { 2 * l } else { 0 };
    let named_hp: i64 = arr(&x["hpSources"])
        .iter()
        .map(|src| n(&src["amount"]) * if yes(&src["perLevel"]) { l } else { 1 })
        .sum();
    let bonus = con + tough + dragon + feat_hp + named_hp + n(&b["hpBonus"]);
    let total = |base: i64| if l == 0 { 0 } else { l.max(base + bonus - con) };
    let auto = total(gained);
    let potential = json!({"rows":hit_sources,"average":total(average_twice/2),"possible":total(possible),"feat":feat_hp,"named":named_hp,"bonus":bonus});
    let max = if b["hpMaxOverride"].is_number() {
        n(&b["hpMaxOverride"])
    } else {
        auto
    };
    let hp = if b["hpCur"].is_null() {
        max
    } else {
        max.min(n(&b["hpCur"]))
    };
    let mut prof = arr(if b["saveProf"].is_array() {
        &b["saveProf"]
    } else {
        &x["classSaves"]
    })
    .to_vec();
    let mut notes = vec![];
    let monk = lv("monk");
    if monk >= 14 {
        prof = AB.iter().map(|a| json!(a)).collect();
        notes.push("Diamond Soul: proficient in all saves".to_string())
    }
    if lv("rogue") >= 15 && !prof.iter().any(|a| a == "WIS") {
        prof.push(json!("WIS"));
        notes.push("Slippery Mind: WIS save proficiency".into())
    }
    let aura = if lv("paladin") >= 6 {
        m("CHA").max(1)
    } else {
        0
    };
    if aura > 0 {
        notes.push(format!("Aura of Protection: +{aura} to all saves"))
    }
    let bonus: i64 = items.iter().map(|i| n(&i["save"])).sum();
    let mut saves = json!({});
    for a in AB {
        saves[a] = json!(m(a) + if prof.iter().any(|v| v == a) { p } else { 0 } + aura + bonus)
    }
    let jack = if lv("bard") >= 2 { p.div_euclid(2) } else { 0 };
    let athlete = if x["champion"] == true && lv("fighter") >= 7 {
        (p + 1).div_euclid(2)
    } else {
        0
    };
    let half = |a: &str| {
        jack.max(if matches!(a, "STR" | "DEX" | "CON") {
            athlete
        } else {
            0
        })
    };
    let skills: Vec<_> = arr(&x["skills"])
        .iter()
        .map(|r| {
            let name = s(&r[0]);
            let a = s(&r[1]);
            let pl = n(&b["skills"][name]);
            let val = m(a) + if pl != 0 { pl * p } else { half(a) };
            json!({"n":name,"a":a,"lv":pl,"val":val,"half":pl==0&&half(a)>0})
        })
        .collect();
    let passive = |k: &str| {
        10 + skills
            .iter()
            .find(|v| v["n"] == k)
            .map_or(0, |v| n(&v["val"]))
    };
    let init = dex + half("DEX");
    let shield = yes(&b["shield"]);
    let armor = yes(&b["armor"]);
    let manual = b["acOverride"].is_number();
    let mut ac = 10 + dex;
    let mut why = "10 + DEX".to_string();
    if !armor {
        for (ok, v, label) in [
            (
                lv("barbarian") > 0,
                10 + dex + m("CON"),
                "Unarmored Defense (Barbarian)",
            ),
            (
                monk > 0 && !shield,
                10 + dex + m("WIS"),
                "Unarmored Defense (Monk)",
            ),
            (dragon > 0, 13 + dex, "Draconic Resilience"),
        ] {
            if ok && v > ac {
                ac = v;
                why = label.to_string()
            }
        }
    }
    let mut speed = n(&b["speed"]);
    let mut sn = vec![];
    let mut an = vec![];
    let worn = &x["worn"];
    if worn.is_array() {
        let name = s(&worn[0]);
        let req = n(&worn[3]);
        let (v, label) = match s(&worn[1]) {
            "light" => (dex, " + DEX"),
            "medium" => (dex.min(2), " + DEX (max 2)"),
            _ => (0, ""),
        };
        ac = n(&worn[2]) + v;
        why = format!("{name}{label}");
        if yes(&worn[4]) {
            an.push(format!("{name}: disadvantage on Stealth checks"))
        }
        if req > st {
            an.push(format!("{name} needs STR {req}: speed drops by 10 ft"));
            speed -= 10;
            sn.push(format!("{name} without STR {req}: -10 ft"))
        }
    }
    if manual {
        ac = n(&b["acOverride"]);
        why = "Set by hand".into()
    } else {
        for f in items {
            if !(yes(&f["noArmor"]) && (armor || shield)) {
                ac += n(&f["ac"])
            }
        }
        if armor
            && ["styleF", "styleP", "styleR"]
                .iter()
                .any(|k| b["cpicks"][*k] == "Defense")
        {
            ac += 1
        }
    }
    if shield {
        ac += 2;
        why += " + shield"
    }
    let suit = n(&x["suitSpeed"]);
    if suit != 0 {
        speed = (speed + suit).max(0);
        sn.push(format!("Space suit servos: {suit:+} ft").replace('-', "−"))
    }
    if lv("barbarian") >= 5 && s(&worn[1]) != "heavy" {
        speed += 10;
        sn.push("Fast Movement +10".into())
    }
    if monk >= 2 && !shield && !armor {
        let um = 10 + 5 * ((monk - 2) / 4).min(4);
        speed += um;
        sn.push(format!("Unarmored Movement +{um}"))
    }
    let ex = n(&b["exhaustion"]);
    if b["ruleset"] == "2024" {
        if ex > 0 {
            speed = (speed - 5 * ex).max(0);
            sn.push(format!("Exhaustion {ex}: -{} ft (2024 rules)", 5 * ex))
        }
    } else if ex >= 5 {
        speed = 0;
        sn.push("Exhaustion 5: speed 0".into())
    } else if ex >= 2 {
        speed = speed.div_euclid(2);
        sn.push("Exhaustion 2+: speed halved".into())
    }
    let capacity = (st * 15) as f64
        * match s(&b["size"]) {
            "Tiny" => 0.5,
            "Large" => 2.,
            _ => 1.,
        };
    let carried = x["weight"].as_f64().unwrap_or(0.)
        + ["cp", "sp", "ep", "gp", "pp"]
            .iter()
            .map(|k| n(&b["coins"][*k]))
            .sum::<i64>() as f64
            / 50.;
    if yes(&b["encVar"]) {
        if carried > (st * 10) as f64 {
            speed = (speed - 20).max(0);
            sn.push("Heavily encumbered: -20 ft, disadvantage on STR, DEX and CON rolls".into())
        } else if carried > (st * 5) as f64 {
            speed = (speed - 10).max(0);
            sn.push("Encumbered: -10 ft".into())
        }
    }
    let sa = s(&x["sa"]);
    let path = |v: i64| {
        if sa.is_empty() {
            V::Null
        } else {
            json!(p + m(sa) + v)
        }
    };
    let alt = |k: &str, v: V| if ov[k].is_number() { ov[k].clone() } else { v };
    json!({"score":score,"m":mods,"pb":p,"L":l,"hpMax":max,"autoMax":auto,"hpCur":hp,"hpDice":dice,"conHP":con,"toughHP":tough,"draconicHP":dragon,"hitDice":hit,"pool":pool,"potential":potential,
 "saveProf":prof,"saveNotes":notes,"saves":saves,"skills":skills,"jack":jack,"athlete":athlete,"passive":over("passive",passive("Perception")),"passiveInv":passive("Investigation"),"passiveIns":passive("Insight"),
 "ac":ac,"acWhy":why,"init":over("init",init),"speed":over("speed",speed),"suitSpeed":if ov["speed"].is_number(){0}else{suit},"speedNotes":sn,"armorNotes":an,"capacity":capacity,"carried":carried,"dc":alt("pathDc",path(8)),"atk":alt("pathAtk",path(0)),
 "auto":{"pb":pb(l),"init":init,"speed":speed,"passive":passive("Perception"),"pathDc":path(8),"pathAtk":path(0)}})
}
