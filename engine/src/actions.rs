use super::*;
fn slots(x: &V) -> V {
    let mut choices = vec![];
    let mut highest = 0;
    for (i, cap) in arr(&x["slots"]).iter().enumerate() {
        let lv = i as i64 + 1;
        if n(cap) > 0 {
            highest = lv
        }
        if lv >= n(&x["level"]) && n(cap) > n(&x["used"][lv.to_string()]) {
            choices.push(json!({"v":format!("s{lv}"),"lv":lv}))
        }
    }
    let pact = &x["pact"];
    let lv = n(&pact[1]);
    if n(&pact[0]) > 0 {
        highest = highest.max(lv)
    }
    if lv >= n(&x["level"]) && n(&pact[0]) > n(&x["pactUsed"]) {
        choices.push(json!({"v":"p","lv":lv}))
    }
    choices.sort_by_key(|c| n(&c["lv"]));
    let mut out = json!({"choices":choices,"highest":highest});
    if let Some(pick) = choices.iter().find(|v| v["v"] == x["pick"]) {
        let k = n(&pick["lv"]).to_string();
        if pick["v"] == "p" {
            out["patch"] = json!({"pactUsed":n(&x["pactUsed"])+1})
        } else {
            let mut used = x["used"].clone();
            used[&k] = json!(n(&used[&k]) + 1);
            out["patch"] = json!({"slotsUsed":used})
        }
    }
    out
}
fn suit(x: &V) -> V {
    let mut v = json!({"on":x["suit"]["on"],"unpriced":false,"scrap":x["suit"]["scrap"]});
    let mut total = 0;
    for part in arr(&x["parts"]) {
        let k = s(&part["k"]);
        let t = x["suit"]["parts"][k].as_str().unwrap_or("factory");
        let row = &part["cells"][t];
        if row[0].is_null() {
            v["unpriced"] = json!(true)
        }
        total += n(&row[0]);
        match k {
            "air" => {
                let h = n(&part["hours"][t]);
                v["hours"] = json!(h);
                v["air"] = json!(x["suit"]["air"].as_i64().unwrap_or(h).min(h))
            }
            "material" => v["mishap"] = part["mishap"][t].clone(),
            "sensor" => v["luck"] = part["luck"][t].clone(),
            "lights" => v["lights"] = row[1].clone(),
            "servos" => {
                v["servos"] = row[1].clone();
                v["speedMod"] = part["speed"][t].clone()
            }
            _ => {}
        }
    }
    v["total"] = json!(total);
    v
}
fn pools(x: &V) -> V {
    let l = n(&x["level"]);
    let e = n(&x["eff"]);
    let r = &x["res"];
    let mut out = json!({});
    for k in "amber crystal immolate interrupt slash worldrem surge castle focus lux reign clarion endure preempt damocles blade arbiter starcall nodes stock comedic captive disguise eword chorus ruin undying annihil way onward resonate hunger bite consume devour horizon".split_whitespace(){
 let max=match k{
 "amber"=>l*2,"immolate"|"surge"|"lux"|"damocles"|"captive"|"eword"=>2,
 "interrupt"|"endure"|"comedic"|"disguise"|"onward"|"bite"|"consume"=>e,
 "focus"=>if e>=5&&x["archetype"]=="chaser"{6}else{99},
 "reign"=>l,"preempt"=>e/2,"blade"=>3,"nodes"=>l+e,"stock"=>if e>=5{2}else{1},
 "chorus"=>n(&x["chorus"]),"ruin"=>e+2,"way"=>n(&x["way"]),"hunger"=>5,_=>1};
 let default=match k{"focus"|"preempt"|"blade"|"comedic"|"ruin"|"hunger"=>0,"nodes"=>l.min(max),_=>max};
 let raw=r[k].as_i64().unwrap_or(default);
 // Some resources can temporarily exceed their normal maximum (e.g. Crystallize).
 let cur=match k{"reign"|"preempt"|"damocles"|"blade"|"nodes"|"stock"|"comedic"|"disguise"|"chorus"|"ruin"|"way"|"onward"|"hunger"|"bite"|"consume"=>raw.min(max),_=>raw};
 out[k]=json!({"cur":cur,"max":max});
 }
    out
}
fn magic(x: &V) -> V {
    let name = s(&x["mi"]);
    let mut ac = n(&x["fac"]);
    let mut save = n(&x["fsv"]);
    let mut set = json!({});
    let mut inc = json!({});
    for prefix in ["Armor, +", "Shield, +", "Shield +"] {
        if let Some(t) = name.strip_prefix(prefix) {
            if t.len() == 1 {
                ac += t.parse::<i64>().unwrap_or(0)
            }
        }
    }
    match name {
        "Ring of Protection" | "Cloak of Protection" => {
            ac += 1;
            save += 1
        }
        "Bracers of Defense" => ac += 2,
        "Ioun Stone of Protection" => ac += 1,
        "Stone of Good Luck (Luckstone)" => save += 1,
        "Amulet of Health" => set["CON"] = json!(19),
        "Gauntlets of Ogre Power" => set["STR"] = json!(19),
        "Headband of Intellect" => set["INT"] = json!(19),
        "Belt of Hill Giant Strength" => set["STR"] = json!(21),
        "Belt of Stone Giant Strength" | "Belt of Frost Giant Strength" => set["STR"] = json!(23),
        "Belt of Fire Giant Strength" => set["STR"] = json!(25),
        "Belt of Cloud Giant Strength" => set["STR"] = json!(27),
        "Belt of Storm Giant Strength" => set["STR"] = json!(29),
        _ => {}
    }
    if let Some(t) = name.strip_prefix("Ioun Stone of ") {
        let k = match t {
            "Agility" => "DEX",
            "Fortitude" => "CON",
            "Insight" => "WIS",
            "Intellect" => "INT",
            "Leadership" => "CHA",
            "Strength" => "STR",
            _ => "",
        };
        if !k.is_empty() {
            inc[k] = json!(2)
        }
    }
    json!({"ac":ac,"save":save,"inc":inc,"set":set,"noArmor":name=="Bracers of Defense"})
}
pub fn run(op: &str, x: &V) -> V {
    let e = n(&x["eff"]);
    let v = n(&x["cur"]);
    let delta = n(&x["delta"]);
    match op {
        "magic" => magic(x),
        "suit" => suit(x),
        "slots" => slots(x),
        "pools" => pools(x),
        "point" => json!(["STR", "DEX", "CON", "INT", "WIS", "CHA"]
            .iter()
            .map(|k| match n(&x[*k]) {
                i @ 8..=13 => i - 8,
                14 => 7,
                15 => 9,
                _ => 99,
            })
            .sum::<i64>()),
        "change" => json!((v + delta).clamp(0, x["max"].as_i64().unwrap_or(i64::MAX).max(0))),
        "effective" => json!(
            n(&x["floor"])
                + i64::from(yes(&x["eligible"]) && n(&x["approved"]) == n(&x["floor"]) + 1)
        ),
        "conc" => {
            json!((n(&x["dmg"]) / 2).clamp(10, if x["rules"] == "2024" { 30 } else { i64::MAX }))
        }
        "advance" => {
            let next = n(&x["turn"]) + 1;
            let wrap = next >= n(&x["len"]);
            json!({"turn":if wrap{0}else{next},"round":n(&x["round"])+i64::from(wrap)})
        }
        "init" => {
            let mut rows = arr(x).to_vec();
            for row in &mut rows {
                row["init"] = json!(combat::die(20) + n(&row["b"]))
            }
            rows.sort_by_key(|r| (-n(&r["init"]), -n(&r["b"])));
            json!({"round":1,"turn":0,"list":rows})
        }
        "die" => json!(combat::die(n(x).max(1))),
        "chorusDie" => json!(if n(x) >= 5 {
            10
        } else if n(x) >= 3 {
            8
        } else {
            6
        }),
        "mawDie" => json!(if n(x) >= 5 {
            12
        } else if n(x) >= 3 {
            10
        } else {
            8
        }),
        "crit" => {
            let mode = s(&x["mode"]);
            if mode == "off" {
                return V::Null;
            }
            let mut list: Vec<_> = arr(&x["list"])
                .iter()
                .filter(|r| mode == "both" || r[0] == if mode == "funny" { "f" } else { "d" })
                .collect();
            if yes(&x["avoid"]) && list.len() > 1 {
                list.retain(|r| r[1] != x["avoid"])
            }
            if list.is_empty() {
                return V::Null;
            }
            list[(combat::die(list.len() as i64) - 1) as usize].clone()
        }
        "power" => {
            let temp = n(&x["temp"]);
            let hp = n(&x["hp"]);
            let l = n(&x["level"]);
            let m = n(&x["mod"]);
            match s(&x["action"]) {
                "feed" => {
                    json!({"gain":v+e,"hpTemp":temp.max(v+e),"hunger":if yes(&x["horizon"]){v}else{0},"healed":if x["appetite"]=="flesh"{(e+m).max(0)}else{0}})
                }
                "annihil" => json!({"hpCur":hp-hp/2,"lost":hp/2,"ruin":0,"annihil":0}),
                "crystal" => json!({"amber":v+l*l,"crystal":0}),
                "castle" => json!({"hpTemp":temp.max(l+e),"gain":l+e}),
                "damocles" if v > 0 => json!({"damocles":v-1,"blade":3}),
                "undying" => json!({"hpCur":1,"deathS":0,"deathF":0,"ruin":e+2,"undying":0}),
                "amberHp" if v >= 5 => json!({"amber":v-5,"hpTemp":temp+1}),
                "hunger" => json!(if yes(&x["gulp"]) { v } else { (v + 1).min(5) }),
                _ => V::Null,
            }
        }
        _ => progression::run(op, x),
    }
}
