/* ---------- Rules ---------- */
const EFFORT = [null,
  {n:"Trash mob", xp:10,  dmg:2},
  {n:"Grunt",     xp:20,  dmg:3},
  {n:"Elite",     xp:40,  dmg:5},
  {n:"Mini-boss", xp:80,  dmg:8},
  {n:"Raid boss", xp:150, dmg:12}];
const EPIC_CAP = 2;
const EST_OPTIONS = [5,10,15,30,45,60,90,120,180,240];
const STATS = {
  STR:{n:"Strength",     hint:"Chores, errands, heavy lifting"},
  INT:{n:"Intelligence", hint:"Work, study, planning"},
  CON:{n:"Constitution", hint:"Health, exercise, sleep, self-care"},
  DEX:{n:"Dexterity",    hint:"Practice, crafts, precision work"},
  CHA:{n:"Charisma",     hint:"People, calls, email, pets"}};
/* Older saves and Questlog imports used a fourth stat, Wisdom; its health/admin quests now train Constitution. */
const fixStat=k=>k==="WIS"?"CON":STATS[k]?k:"INT";
const TITLES = [[1,"Fresh Meat"],[3,"Crawler"],[5,"Floor Regular"],[8,"Crowd Pleaser"],[12,"Fan Favorite"],[17,"Sponsor Darling"],[23,"Ratings Juggernaut"],[30,"Living Legend"]];
/* Every item in the dungeon. Items with a price are also sold in the safe room shop; everything can drop from boxes.
   Each needs a slot and a look in avatarSVG and lootIconSVG. */
const ITEMS = [
  {id:"w1",slot:"weapon",n:"Table Leg of Smiting",                 rar:"common",   price:60,  bonus:.03, d:"+3% XP"},
  {id:"a1",slot:"armor", n:"Hand-Me-Down Leather Vest",            rar:"common",   price:80,  bonus:.20, d:"Overdue damage −20%"},
  {id:"h1",slot:"head",  n:"Plumed Helm of Look At Me",            rar:"common",   price:50,  bonus:0,   d:"Cosmetic · head"},
  {id:"l1",slot:"head",  n:"Suspiciously Damp Leather Cap",        rar:"common",              bonus:0,   d:"Cosmetic · head"},
  {id:"c1",slot:"cape",  n:"Crimson Cape (Dry Clean Only)",        rar:"uncommon", price:90,  bonus:0,   d:"Cosmetic · back"},
  {id:"w2",slot:"weapon",n:"Gently Used Longsword",                rar:"uncommon", price:220, bonus:.06, d:"+6% XP"},
  {id:"a2",slot:"armor", n:"Chain Mail, Previously Owned",         rar:"uncommon", price:260, bonus:.35, d:"Overdue damage −35%"},
  {id:"l2",slot:"cape",  n:"Cloak of Leaving Parties Early",       rar:"uncommon",            bonus:0,   d:"Cosmetic · back"},
  {id:"l3",slot:"head",  n:"Horned Helm (Horns Sold Separately)",  rar:"rare",                bonus:.02, d:"+2% XP"},
  {id:"l4",slot:"weapon",n:"Fire Axe, Break Glass",                rar:"rare",                bonus:.05, d:"+5% XP"},
  {id:"l5",slot:"armor", n:"Studded Stage Jacket",                 rar:"rare",                bonus:.30, d:"Overdue damage −30%"},
  {id:"w3",slot:"weapon",n:"Greatsword of Mild Inconvenience",     rar:"epic",                bonus:.10, d:"+10% XP"},
  {id:"a3",slot:"armor", n:"Plate Armor of Overcompensation",      rar:"epic",                bonus:.50, d:"Overdue damage −50%"},
  {id:"l6",slot:"cape",  n:"Ermine Mantle of Unearned Confidence", rar:"epic",                bonus:.02, d:"+2% XP"},
  {id:"l7",slot:"head",  n:"Crown of the Audience Favorite",       rar:"legendary",           bonus:.03, d:"+3% XP"},
  {id:"l8",slot:"weapon",n:"Spine of Something Expensive",         rar:"legendary",           bonus:.12, d:"+12% XP"},
  /* Rings: loot only. Each has its own perk (fx); only the ring you're wearing counts. bonus just ranks them for the default pick. */
  {id:"r1",slot:"ring",n:"Brass Knuckle Ring of Mild Threat",      rar:"common",   bonus:.01, fx:{dmg:.05},          band:"#c99a3c",gem:null,     d:"+5% boss damage"},
  {id:"r2",slot:"ring",n:"Mood Ring (Permanently Grumpy)",         rar:"common",   bonus:.02, fx:{hp:10},            band:"#c9cdd6",gem:"#4b2a6b",d:"+10 max HP"},
  {id:"r3",slot:"ring",n:"Ring of the Penny Pincher",              rar:"uncommon", bonus:.03, fx:{gold:.08},         band:"#d4ad55",gem:"#3fae5a",d:"+8% gold"},
  {id:"r4",slot:"ring",n:"Signet of Showing Up",                   rar:"uncommon", bonus:.04, fx:{xp:.04},           band:"#c9cdd6",gem:"#e8283c",d:"+4% XP"},
  {id:"r5",slot:"ring",n:"Band of Perfect Timing",                 rar:"rare",     bonus:.05, fx:{win:.05},          band:"#d4ad55",gem:"#8fb8c8",d:"Accuracy window 5% wider each side"},
  {id:"r6",slot:"ring",n:"Ring of Thick Skin",                     rar:"rare",     bonus:.06, fx:{armor:.15},        band:"#8a8f9c",gem:"#7a4a26",d:"Overdue damage −15%"},
  {id:"r7",slot:"ring",n:"Loop of the Loot Goblin",                rar:"epic",     bonus:.07, fx:{gold:.12,xp:.03},  band:"#d4ad55",gem:"#ab8fd6",d:"+12% gold, +3% XP"},
  {id:"r8",slot:"ring",n:"Ring of Ruthless Priorities",            rar:"legendary",bonus:.08, fx:{xp:.06,dmg:.10},   band:"#111111",gem:"#d4ad55",d:"+6% XP, +10% boss damage"},
  /* Magical items: very rare (Gold and Platinum boxes only). Drawn like their base item, plus an animated effect. */
  {id:"m1",slot:"weapon",n:"Flamebrand Longsword, Still Lit",      rar:"magical",  bonus:.14, base:"w2", magic:"fire",   mfx:{dmg:.15},  d:"+14% XP · +15% boss damage"},
  {id:"m2",slot:"weapon",n:"Frostbite Greatsword of Cold Feet",    rar:"magical",  bonus:.16, base:"w3", magic:"frost",  mfx:{armor:.20},d:"+16% XP · overdue damage −20%"},
  {id:"m3",slot:"weapon",n:"Storm-Forged Fire Axe, Break Sky",     rar:"magical",  bonus:.14, base:"l4", magic:"storm",  mfx:{gold:.15}, d:"+14% XP · +15% gold"},
  {id:"m4",slot:"armor", n:"Radiant Plate of Insufferable Glow",   rar:"magical",  bonus:.60, base:"a3", magic:"radiant",mfx:{hp:25},    d:"Overdue damage −60% · +25 max HP"},
  /* Pet trinkets: worn by your active pet. They boost the pet's own passive (counts as extra bond levels) or how fast bond grows. */
  {id:"t1",slot:"trinket",n:"Spiked Collar (Mostly Decorative)",  rar:"common",   bonus:.01, look:"spikes", fx:{lv:1},        d:"Pet counts as +1 bond level"},
  {id:"t2",slot:"trinket",n:"Lucky Bandana",                      rar:"uncommon", bonus:.02, look:"bandana",fx:{lv:2},        d:"Pet counts as +2 bond levels"},
  {id:"t3",slot:"trinket",n:"Jingle Bell of Constant Attention",  rar:"rare",     bonus:.03, look:"bell",   fx:{rate:.5},     d:"Bond grows 50% faster"},
  {id:"t4",slot:"trinket",n:"Tiny Wizard Hat",                    rar:"rare",     bonus:.04, look:"hat",    fx:{lv:2,rate:.25},d:"Pet counts as +2 bond levels, bond grows 25% faster"},
  {id:"t5",slot:"trinket",n:"Gilded Name Tag",                    rar:"legendary",bonus:.05, look:"tag",    fx:{lv:3},        d:"Pet counts as +3 bond levels"},
  {id:"t6",slot:"trinket",n:"Ember Collar",                       rar:"magical",  bonus:.06, look:"ember",  magic:"ember", fx:{lv:3,rate:1}, d:"Pet counts as +3 bond levels, bond grows twice as fast"},
  {id:"m5",slot:"ring",  n:"Ember Heart Ring",                     rar:"magical",  bonus:.09, magic:"ember", fx:{xp:.08,gold:.10,hp:15}, band:"#d4ad55",gem:"#ff4d2e",d:"+8% XP, +10% gold, +15 max HP"},
  /* ---- Expansion: a second wave of loot, two or more per tier in every slot ---- */
  {id:"w4",slot:"weapon",n:"Rusty Spatula of Flipping",            rar:"common",   price:40,  bonus:.02, d:"+2% XP"},
  {id:"w5",slot:"weapon",n:"Broom of Sweeping Statements",         rar:"common",              bonus:.03, d:"+3% XP"},
  {id:"w6",slot:"weapon",n:"Dagger of Quick Wins",                 rar:"uncommon", price:180, bonus:.05, d:"+5% XP"},
  {id:"w7",slot:"weapon",n:"Mace of Morning Routines",             rar:"rare",                bonus:.07, mfx:{dmg:.05}, d:"+7% XP · +5% boss damage"},
  {id:"w8",slot:"weapon",n:"Spear of Long-Term Goals",             rar:"rare",                bonus:.08, d:"+8% XP"},
  {id:"w9",slot:"weapon",n:"Warhammer of Hard Deadlines",          rar:"epic",                bonus:.11, mfx:{dmg:.05}, d:"+11% XP · +5% boss damage"},
  {id:"w10",slot:"weapon",n:"Scythe of Clearing the Backlog",      rar:"legendary",           bonus:.13, mfx:{dmg:.10}, d:"+13% XP · +10% boss damage"},
  {id:"m6",slot:"weapon",n:"Venom Dagger, Lightly Expired",        rar:"magical",  bonus:.12, base:"w6", magic:"venom", mfx:{gold:.15,dmg:.05}, d:"+12% XP · +15% gold · +5% boss damage"},
  {id:"a4",slot:"armor", n:"Oversized Hoodie of Avoidance",        rar:"common",   price:60,  bonus:.15, d:"Overdue damage −15%"},
  {id:"a5",slot:"armor", n:"Padded Gambeson of Comfort",           rar:"uncommon", price:200, bonus:.28, d:"Overdue damage −28%"},
  {id:"a6",slot:"armor", n:"Bronze Breastplate, Polished Once",    rar:"rare",                bonus:.40, d:"Overdue damage −40%"},
  {id:"a7",slot:"armor", n:"Dragonscale Vest of Tax Season",       rar:"epic",                bonus:.52, d:"Overdue damage −52%"},
  {id:"a8",slot:"armor", n:"Obsidian Plate of Boundaries",         rar:"legendary",           bonus:.58, mfx:{hp:10}, d:"Overdue damage −58% · +10 max HP"},
  {id:"m7",slot:"armor", n:"Shadowweave of Unread Messages",       rar:"magical",  bonus:.55, magic:"shadow", mfx:{xp:.08}, d:"Overdue damage −55% · +8% XP"},
  {id:"h2",slot:"head",  n:"Paper Crown from a Restaurant",        rar:"common",   price:30,  bonus:0,   d:"Cosmetic · head"},
  {id:"h3",slot:"head",  n:"Hard Hat of Workplace Safety",         rar:"uncommon", price:70,  bonus:.01, d:"+1% XP"},
  {id:"h4",slot:"head",  n:"Wizard Cap of Overthinking",           rar:"rare",                bonus:.03, d:"+3% XP"},
  {id:"h5",slot:"head",  n:"Viking Helm of Pillaging Your Inbox",  rar:"epic",                bonus:.04, d:"+4% XP"},
  {id:"h6",slot:"head",  n:"Halo of Inbox Zero",                   rar:"legendary",           bonus:.05, d:"+5% XP"},
  {id:"m8",slot:"head",  n:"Circlet of Second Sight",              rar:"magical",  bonus:.05, magic:"arcane", mfx:{win:.05}, d:"+5% XP · accuracy window 5% wider"},
  {id:"c2",slot:"cape",  n:"Bath Towel Cape (Still Damp)",         rar:"common",   price:40,  bonus:0,   d:"Cosmetic · back"},
  {id:"c3",slot:"cape",  n:"Checkered Picnic Cape",                rar:"uncommon",            bonus:.01, d:"+1% XP"},
  {id:"c4",slot:"cape",  n:"Velvet Cloak of Dramatic Exits",       rar:"rare",                bonus:.02, d:"+2% XP"},
  {id:"c5",slot:"cape",  n:"Phoenix Feather Mantle",               rar:"legendary",           bonus:.04, d:"+4% XP"},
  {id:"m9",slot:"cape",  n:"Starfield Cloak",                      rar:"magical",  bonus:.04, magic:"stars", mfx:{gold:.10}, d:"+4% XP · +10% gold"},
  {id:"r9",slot:"ring",n:"Plastic Gumball Ring",                   rar:"common",   bonus:.011, fx:{hp:5},            band:"#ff6fb5",gem:"#7fd8ff",d:"+5 max HP"},
  {id:"r10",slot:"ring",n:"Copper Band of Chores",                 rar:"uncommon", bonus:.031, fx:{dmg:.03,gold:.03},band:"#c96f3c",gem:null,     d:"+3% boss damage, +3% gold"},
  {id:"r11",slot:"ring",n:"Sapphire of Second Wind",               rar:"rare",     bonus:.051, fx:{hp:20},           band:"#c9cdd6",gem:"#2f78d0",d:"+20 max HP"},
  {id:"r12",slot:"ring",n:"Opal of Overtime",                      rar:"epic",     bonus:.071, fx:{xp:.06},          band:"#d4ad55",gem:"#f3e9ff",d:"+6% XP"},
  {id:"r13",slot:"ring",n:"Band of the Night Owl",                 rar:"legendary",bonus:.081, fx:{xp:.07,win:.05},  band:"#2a2438",gem:"#9b6bff",d:"+7% XP, accuracy window 5% wider"},
  {id:"t7",slot:"trinket",n:"Clip-On Bow Tie",                     rar:"common",   bonus:.011, look:"bowtie", fx:{rate:.25},      d:"Bond grows 25% faster"},
  {id:"t8",slot:"trinket",n:"Tiny Top Hat",                        rar:"uncommon", bonus:.021, look:"tophat", fx:{lv:1,rate:.25}, d:"Pet counts as +1 bond level, bond grows 25% faster"},
  {id:"t9",slot:"trinket",n:"Flower Crown of Good Vibes",          rar:"rare",     bonus:.031, look:"flowers",fx:{lv:2},          d:"Pet counts as +2 bond levels"},
  {id:"t10",slot:"trinket",n:"Silver Medallion of Good Boy Points",rar:"epic",     bonus:.041, look:"medal",  fx:{lv:2,rate:.5},  d:"Pet counts as +2 bond levels, bond grows 50% faster"},
  {id:"t11",slot:"trinket",n:"Tiny Crown of the Real Boss",        rar:"legendary",bonus:.051, look:"crown",  fx:{lv:3,rate:.25}, d:"Pet counts as +3 bond levels, bond grows 25% faster"},
  /* ---- Expansion II: gloves, and a second wave of everything else ---- */
  /* Gloves: your best pair adds boss damage (bonus), whatever your crawler wears. look = drawing style, c = colour. */
  {id:"g1",slot:"gloves",n:"Fingerless Gamer Gloves",                rar:"common",   price:50,  bonus:.03, look:"fingerless",c:"#2a2733",d:"+3% boss damage"},
  {id:"g2",slot:"gloves",n:"Yellow Dish Gloves of Scrubbing",        rar:"common",   price:40,  bonus:.03, look:"rubber",    c:"#f0d23a",d:"+3% boss damage"},
  {id:"g3",slot:"gloves",n:"Oven Mitts of Hot Takes",                rar:"uncommon", price:140, bonus:.05, look:"mitt",      c:"#e8283c",d:"+5% boss damage"},
  {id:"g4",slot:"gloves",n:"Hand Wraps of Knuckling Down",           rar:"uncommon",            bonus:.05, look:"wraps",     c:"#eeeae0",d:"+5% boss damage"},
  {id:"g5",slot:"gloves",n:"Studded Leather Gloves",                 rar:"rare",                bonus:.07, look:"studded",   c:"#7a4a26",d:"+7% boss damage"},
  {id:"g6",slot:"gloves",n:"Boxing Gloves of Punching Up",           rar:"rare",                bonus:.08, look:"boxing",    c:"#d8343c",d:"+8% boss damage"},
  {id:"g7",slot:"gloves",n:"Iron Gauntlets of Firm Handshakes",      rar:"epic",                bonus:.10, look:"plate",     c:"#b9bec9",d:"+10% boss damage"},
  {id:"g8",slot:"gloves",n:"Spiked Gauntlets of No Small Talk",      rar:"epic",                bonus:.11, look:"spiked",    c:"#3a3150",d:"+11% boss damage"},
  {id:"g9",slot:"gloves",n:"Clawed Gauntlets of the Night Shift",    rar:"legendary",           bonus:.13, look:"claw",      c:"#2a2438",mfx:{xp:.03},  d:"+13% boss damage · +3% XP"},
  {id:"g10",slot:"gloves",n:"Gilded Gauntlets of Middle Management", rar:"legendary",           bonus:.14, look:"plate",     c:"#d4ad55",mfx:{gold:.08},d:"+14% boss damage · +8% gold"},
  {id:"g11",slot:"gloves",n:"Stormcaller Gauntlets",                 rar:"magical",             bonus:.16, look:"plate",     c:"#2c3f9e",magic:"storm", mfx:{xp:.06},  d:"+16% boss damage · +6% XP",mnote:"Lightning jumps between your knuckles. Don't touch the server rack."},
  {id:"g12",slot:"gloves",n:"Void Grasp Gauntlets",                  rar:"magical",             bonus:.17, look:"claw",      c:"#1a1426",magic:"shadow",mfx:{armor:.10},d:"+17% boss damage · overdue damage −10%",mnote:"Your hands trail darkness. Doorknobs have started avoiding you."},
  /* Weapons */
  {id:"w11",slot:"weapon",n:"Plunger of Last Resort",               rar:"common",   price:45,  bonus:.03, d:"+3% XP"},
  {id:"w12",slot:"weapon",n:"Mechanical Keyboard of Loud Typing",   rar:"common",              bonus:.03, d:"+3% XP"},
  {id:"w13",slot:"weapon",n:"Walking Stick of Getting Your Steps In",rar:"uncommon",price:160, bonus:.05, d:"+5% XP"},
  {id:"w14",slot:"weapon",n:"Butcher's Cleaver of Meal Prep",       rar:"uncommon",            bonus:.06, d:"+6% XP"},
  {id:"w15",slot:"weapon",n:"Rapier of Polite Disagreement",        rar:"rare",                bonus:.07, mfx:{win:.03}, d:"+7% XP · accuracy window 3% wider"},
  {id:"w16",slot:"weapon",n:"Morning Star of Monday Mornings",      rar:"rare",                bonus:.08, mfx:{dmg:.05}, d:"+8% XP · +5% boss damage"},
  {id:"w22",slot:"weapon",n:"Bronze Mace of Morning Meetings",      rar:"uncommon",            bonus:.05, base:"w7", tint:{"#b9bec9":"#d29a4a","#8a8f9c":"#9a6a2a"}, d:"+5% XP"},
  {id:"w17",slot:"weapon",n:"Katana of Clean Cuts",                 rar:"epic",                bonus:.11, mfx:{dmg:.06}, d:"+11% XP · +6% boss damage"},
  {id:"w18",slot:"weapon",n:"Trident of Triple Booking",            rar:"epic",                bonus:.11, mfx:{gold:.05},d:"+11% XP · +5% gold"},
  {id:"w19",slot:"weapon",n:"Flail of Flailing Wildly",             rar:"epic",                bonus:.10, mfx:{dmg:.08}, d:"+10% XP · +8% boss damage"},
  {id:"w23",slot:"weapon",n:"Gilded Longsword of the Promotion",    rar:"legendary",           bonus:.13, base:"w2", tint:{"#d5d9e2":"#ffe27a","#8a8f9c":"#c99a3c","#c9cdd6":"#d4ad55"}, mfx:{gold:.06}, d:"+13% XP · +6% gold"},
  {id:"w24",slot:"weapon",n:"Obsidian Greatsword of the Overdue",   rar:"legendary",           bonus:.14, base:"w3", tint:{"#d5d9e2":"#3d3354","#5b5f6e":"#1d1a2e"}, mfx:{dmg:.08}, d:"+14% XP · +8% boss damage"},
  {id:"w20",slot:"weapon",n:"Halberd of Hard Boundaries",           rar:"legendary",           bonus:.14, mfx:{dmg:.10}, d:"+14% XP · +10% boss damage"},
  {id:"m10",slot:"weapon",n:"Hellfire Halberd",                     rar:"magical",  bonus:.17, base:"w20",magic:"fire", mfx:{dmg:.15},  d:"+17% XP · +15% boss damage"},
  {id:"m11",slot:"weapon",n:"Thunderstrike Trident",                rar:"magical",  bonus:.16, base:"w18",magic:"storm",mfx:{gold:.15,dmg:.05}, d:"+16% XP · +15% gold · +5% boss damage",mnote:"Every prong crackles. The ceiling tiles are nervous."},
  /* Body armour */
  {id:"a9", slot:"armor",n:"Hi-Vis Safety Vest of Being Seen",      rar:"common",   price:70,  bonus:.16, d:"Overdue damage −16%"},
  {id:"a10",slot:"armor",n:"Grill Apron of Questionable Hygiene",   rar:"common",   price:50,  bonus:.14, d:"Overdue damage −14%"},
  {id:"a11",slot:"armor",n:"Rented Tuxedo of Formal Occasions",     rar:"uncommon",            bonus:.27, d:"Overdue damage −27%"},
  {id:"a12",slot:"armor",n:"Wizard Robe of Billable Hours",         rar:"rare",                bonus:.36, mfx:{xp:.02}, d:"Overdue damage −36% · +2% XP"},
  {id:"a13",slot:"armor",n:"Tactical Vest of Too Many Pockets",     rar:"rare",                bonus:.39, d:"Overdue damage −39%"},
  {id:"a17",slot:"armor",n:"Steel Breastplate, Polished Twice",     rar:"epic",                bonus:.46, d:"Overdue damage −46%"},
  {id:"a14",slot:"armor",n:"Bone Ribcage of the Last Guy",          rar:"epic",                bonus:.49, d:"Overdue damage −49%"},
  {id:"a15",slot:"armor",n:"Crimson Dragonscale of Late Fees",      rar:"legendary",           bonus:.56, mfx:{dmg:.05}, d:"Overdue damage −56% · +5% boss damage"},
  {id:"a16",slot:"armor",n:"Crystal Plate of Radical Transparency", rar:"legendary",           bonus:.57, mfx:{hp:15},   d:"Overdue damage −57% · +15 max HP"},
  {id:"m12",slot:"armor",n:"Molten Core Plate",                     rar:"magical",  bonus:.60, magic:"ember", mfx:{dmg:.10}, d:"Overdue damage −60% · +10% boss damage",mnote:"Cracks of lava glow through the plates. Hugs are off the table."},
  /* Headgear */
  {id:"h7", slot:"head",n:"Traffic Cone of Authority",              rar:"common",   price:40,  bonus:.01, d:"+1% XP"},
  {id:"h9", slot:"head",n:"Help Desk Headset of Hold Music",        rar:"uncommon", price:90,  bonus:.02, d:"+2% XP"},
  {id:"h10",slot:"head",n:"Saucepan Helm",                          rar:"uncommon",            bonus:.02, d:"+2% XP"},
  {id:"h11",slot:"head",n:"Rogue's Hood of Leaving Early",          rar:"rare",                bonus:.03, d:"+3% XP"},
  {id:"h12",slot:"head",n:"Great Helm of Not Listening",            rar:"rare",                bonus:.035,d:"+3.5% XP"},
  {id:"h15",slot:"head",n:"Iron Viking Helm of Reply-All",          rar:"epic",                bonus:.04, base:"h5", tint:{"#c98a3c":"#9aa0ad","#a86a24":"#5b5f6e"}, d:"+4% XP"},
  {id:"h13",slot:"head",n:"Antler Crown of the Deep Woods",         rar:"epic",                bonus:.045,d:"+4.5% XP"},
  {id:"h14",slot:"head",n:"Skull Helm of Final Notices",            rar:"legendary",           bonus:.055,mfx:{dmg:.04}, d:"+5.5% XP · +4% boss damage"},
  {id:"m13",slot:"head",n:"Storm Crown",                            rar:"magical",  bonus:.06, magic:"storm", mfx:{dmg:.08}, d:"+6% XP · +8% boss damage",mnote:"Thunder rumbles every time you open your inbox."},
  /* Capes */
  {id:"c6", slot:"cape",n:"Blue Tarp Cape",                         rar:"common",   price:30,  bonus:0,   d:"Cosmetic · back"},
  {id:"c7", slot:"cape",n:"Gingham Tablecloth Cape",                rar:"uncommon", price:80,  bonus:.01, base:"c3", tint:{"#e8283c":"#2f78d0"}, d:"+1% XP"},
  {id:"c8", slot:"cape",n:"Shower Curtain Cape",                    rar:"uncommon",            bonus:.01, d:"+1% XP"},
  {id:"c9", slot:"cape",n:"Moth-Eaten Burial Shroud",               rar:"rare",                bonus:.02, d:"+2% XP"},
  {id:"c10",slot:"cape",n:"Emerald Cloak of Envy",                  rar:"rare",                bonus:.025,base:"c4", tint:{"#5b1f7a":"#1f6a3a"}, d:"+2.5% XP"},
  {id:"c11",slot:"cape",n:"Batwing Cloak of Brooding",              rar:"epic",                bonus:.03, d:"+3% XP"},
  {id:"c12",slot:"cape",n:"Heraldic Banner of the Lower Floors",    rar:"legendary",           bonus:.045,d:"+4.5% XP"},
  {id:"m14",slot:"cape",n:"Cloak of Living Embers",                 rar:"magical",  bonus:.05, magic:"ember", mfx:{dmg:.08}, d:"+5% XP · +8% boss damage",mnote:"Smoulders constantly. You leave little scorch marks on chairs."},
  /* Rings */
  {id:"r14",slot:"ring",n:"Mood Ring (Briefly Optimistic)",         rar:"common",   bonus:.012, fx:{win:.02},          band:"#c9cdd6",gem:"#ff8ad0",d:"Accuracy window 2% wider each side"},
  {id:"r15",slot:"ring",n:"Iron Ring of Grit",                      rar:"uncommon", bonus:.032, fx:{hp:12,armor:.05},  band:"#6b6f7c",gem:null,     d:"+12 max HP, overdue damage −5%"},
  {id:"r16",slot:"ring",n:"Garnet of Grudges",                      rar:"uncommon", bonus:.033, fx:{dmg:.06},          band:"#c9cdd6",gem:"#9c1c2c",d:"+6% boss damage"},
  {id:"r17",slot:"ring",n:"Emerald of Expense Reports",             rar:"rare",     bonus:.052, fx:{gold:.10},         band:"#d4ad55",gem:"#1f9a55",d:"+10% gold"},
  {id:"r18",slot:"ring",n:"Moonstone of Late Nights",               rar:"rare",     bonus:.053, fx:{xp:.05},           band:"#c9cdd6",gem:"#d9e6ff",d:"+5% XP"},
  {id:"r19",slot:"ring",n:"Bloodstone of Bad Ideas",                rar:"epic",     bonus:.072, fx:{dmg:.12},          band:"#2a2438",gem:"#c0102c",d:"+12% boss damage"},
  {id:"r20",slot:"ring",n:"Obsidian Signet of the Syndicate",       rar:"legendary",bonus:.082, fx:{xp:.05,gold:.08,dmg:.05},band:"#111111",gem:"#7a4ad0",d:"+5% XP, +8% gold, +5% boss damage"},
  {id:"m15",slot:"ring",n:"Frostfire Ring",                         rar:"magical",  bonus:.092, magic:"frost", fx:{xp:.07,dmg:.10,armor:.10}, band:"#d9f4ff",gem:"#8fb8c8",d:"+7% XP, +10% boss damage, overdue damage −10%",mnote:"Cold on one side, hot on the other. Nobody can explain it."},
  /* Pet trinkets */
  {id:"t12",slot:"trinket",n:"Hand-Knitted Scarf",                  rar:"common",   bonus:.012, look:"scarf",    fx:{rate:.25},     d:"Bond grows 25% faster"},
  {id:"t13",slot:"trinket",n:"Jester Collar",                       rar:"uncommon", bonus:.022, look:"jester",   fx:{lv:1},         d:"Pet counts as +1 bond level"},
  {id:"t14",slot:"trinket",n:"Propeller Beanie",                    rar:"uncommon", bonus:.023, look:"propeller",fx:{rate:.5},      d:"Bond grows 50% faster"},
  {id:"t15",slot:"trinket",n:"String of Pearls",                    rar:"rare",     bonus:.032, look:"pearls",   fx:{lv:2},         d:"Pet counts as +2 bond levels"},
  {id:"t16",slot:"trinket",n:"Tiny Devil Horns",                    rar:"rare",     bonus:.033, look:"horns",    fx:{lv:1,rate:.5}, d:"Pet counts as +1 bond level, bond grows 50% faster"},
  {id:"t17",slot:"trinket",n:"Gold Chain of Clout",                 rar:"epic",     bonus:.042, look:"chain",    fx:{lv:3},         d:"Pet counts as +3 bond levels"},
  {id:"t18",slot:"trinket",n:"Tiny Halo",                           rar:"legendary",bonus:.052, look:"halo",     fx:{lv:3,rate:.5}, d:"Pet counts as +3 bond levels, bond grows 50% faster"},
  {id:"m16",slot:"trinket",n:"Frost Collar",                        rar:"magical",  bonus:.062, look:"frost",    magic:"frost", fx:{lv:4,rate:.5}, d:"Pet counts as +4 bond levels, bond grows 50% faster",mnote:"Your pet's breath fogs up. It's very proud of this."},
  /* Boots: your best pair grants faster movement speed (bonus = chance a quest moves you an extra room on the
     floor map and the raid floor) and extra max HP (hp). */
  {id:"b1",slot:"boots",n:"Squeaky Sneakers",                      rar:"common",   price:50,  bonus:.05, hp:5,  look:"sneaker",c:"#e8283c",d:"5% faster movement speed · +5 max HP"},
  {id:"b2",slot:"boots",n:"Flip-Flops of Questionable Grip",       rar:"common",   price:35,  bonus:.04, hp:6,  look:"flip",   c:"#3fae5a",d:"4% faster movement speed · +6 max HP"},
  {id:"b3",slot:"boots",n:"Steel-Toe Work Boots",                  rar:"uncommon", price:150, bonus:.08, hp:10, look:"work",   c:"#b8863a",d:"8% faster movement speed · +10 max HP"},
  {id:"b4",slot:"boots",n:"Fuzzy Slippers of Working From Home",   rar:"uncommon",            bonus:.09, hp:8,  look:"slipper",c:"#f08ab4",d:"9% faster movement speed · +8 max HP"},
  {id:"b5",slot:"boots",n:"Ranger Boots of the Back Way",          rar:"rare",                bonus:.12, hp:14, look:"ranger", c:"#7a4a26",d:"12% faster movement speed · +14 max HP"},
  {id:"b6",slot:"boots",n:"Hiking Boots of the Long Way Round",    rar:"rare",                bonus:.13, hp:15, look:"hiker",  c:"#8a6a3a",d:"13% faster movement speed · +15 max HP"},
  {id:"b7",slot:"boots",n:"Iron Greaves of Standing Firm",         rar:"epic",                bonus:.16, hp:22, look:"greave", c:"#9aa0ad",d:"16% faster movement speed · +22 max HP"},
  {id:"b8",slot:"boots",n:"Rocket Roller Skates",                  rar:"epic",                bonus:.20, hp:12, look:"roller", c:"#8fb8c8",d:"20% faster movement speed · +12 max HP"},
  {id:"b9",slot:"boots",n:"Seven-League Boots (Six, Honestly)",    rar:"legendary",           bonus:.25, hp:26, look:"seven",  c:"#5a3920",d:"25% faster movement speed · +26 max HP"},
  {id:"b10",slot:"boots",n:"Shadowstep Boots",                     rar:"legendary",           bonus:.24, hp:30, look:"shadow", c:"#2a2438",d:"24% faster movement speed · +30 max HP"},
  {id:"b11",slot:"boots",n:"Emberstride Boots",                    rar:"magical",             bonus:.30, hp:35, look:"ember",  c:"#7a1a0e",magic:"fire", mfx:{dmg:.05}, d:"30% faster movement speed · +35 max HP · +5% boss damage",mnote:"Every step leaves a little scorch mark. The janitor has questions."},
  {id:"b12",slot:"boots",n:"Frostwalker Greaves",                  rar:"magical",             bonus:.28, hp:40, look:"frost",  c:"#bfe6ff",magic:"frost",mfx:{armor:.05},d:"28% faster movement speed · +40 max HP · overdue damage −5%",mnote:"Puddles freeze where you stand. Very handy on the Flooded Floor."},
  /* Belts: no stat bonus; your best belt sets how many consumables ride on your hotbar (see beltSlots). */
  {id:"bt1",slot:"belt",n:"Frayed Rope Belt",                      rar:"common",   price:60,  bonus:0, belt:2, d:"2 hotbar slots"},
  {id:"bt2",slot:"belt",n:"Duct Tape Belt (Load-Bearing)",         rar:"common",              bonus:0, belt:2, d:"2 hotbar slots"},
  {id:"bt3",slot:"belt",n:"Utility Belt of Mild Preparedness",     rar:"uncommon", price:240, bonus:0, belt:3, d:"3 hotbar slots"},
  {id:"bt4",slot:"belt",n:"Fanny Pack of Bold Choices",            rar:"uncommon",            bonus:0, belt:3, d:"3 hotbar slots"},
  {id:"bt5",slot:"belt",n:"Adventurer's Bandolier",                rar:"rare",                bonus:0, belt:4, d:"4 hotbar slots"},
  {id:"bt6",slot:"belt",n:"Belt of Many Pockets (Most Empty)",     rar:"rare",                bonus:0, belt:4, d:"4 hotbar slots"},
  {id:"bt7",slot:"belt",n:"Girdle of Ominous Jingling",            rar:"epic",                bonus:0, belt:5, d:"5 hotbar slots"},
  {id:"bt8",slot:"belt",n:"Championship Belt (Self-Awarded)",      rar:"legendary",           bonus:0, belt:5, d:"5 hotbar slots"},
  {id:"bt9",slot:"belt",n:"Sash of Bottomless Pockets",            rar:"magical",             bonus:0, belt:6, heal:.5, magic:"arcane", mnote:"Potions come out of it fizzing. They taste like static.", d:"6 hotbar slots · healing potions heal 50% more"},
  /* ---- v3.29.0: more to find (drops and shop) ---- */
  {id:"w25",slot:"weapon",n:"Copper Spatula of Second Breakfast",     rar:"common",   price:55,  bonus:.03, base:"w4", tint:{"#9aa0ad":"#c77b3a","#c9cdd6":"#e0a060"}, d:"+3% XP"},
  {id:"w26",slot:"weapon",n:"Frosted Cleaver of Inbox Triage",        rar:"uncommon",            bonus:.06, base:"w14",tint:{"#c9cdd6":"#8fb8c8","#d5d9e2":"#cfe3ea"}, d:"+6% XP"},
  {id:"w27",slot:"weapon",n:"Verdigris Morning Star of Standups",     rar:"rare",                bonus:.08, base:"w16",tint:{"#d5d9e2":"#7fae94","#8a8f9c":"#4e7a64"}, d:"+8% XP"},
  {id:"w28",slot:"weapon",n:"Oxblood Katana of Final Drafts",         rar:"epic",                bonus:.11, base:"w17",tint:{"#1d1a2e":"#6e1626"}, mfx:{dmg:.03}, d:"+11% XP · +3% boss damage"},
  {id:"w29",slot:"weapon",n:"Moonsilver Halberd of the Polite No",    rar:"legendary",           bonus:.13, base:"w20",tint:{"#d5d9e2":"#eef3fa","#8a8f9c":"#8fb8c8"}, mfx:{armor:.08}, d:"+13% XP · overdue damage −8%"},
  {id:"a18",slot:"armor",n:"Patchwork Doublet of Mended Things",      rar:"common",   price:75,  bonus:.16, d:"Overdue damage −16%"},
  {id:"a19",slot:"armor",n:"Bronze Breastplate of Casual Fridays",    rar:"uncommon",            bonus:.30, d:"Overdue damage −30%"},
  {id:"a20",slot:"armor",n:"Midnight Robe of Deep Focus",             rar:"rare",                bonus:.38, d:"Overdue damage −38%"},
  {id:"a21",slot:"armor",n:"Ashen Scale of Burnt Bridges",            rar:"epic",                bonus:.50, mfx:{hp:8}, d:"Overdue damage −50% · +8 max HP"},
  {id:"h16",slot:"head",n:"Copper Hard Hat of Mild Concern",          rar:"common",   price:45,  bonus:.01, base:"h3", tint:{"#ffc21f":"#c77b3a","#ffb000":"#a8622a"}, d:"+1% XP"},
  {id:"h17",slot:"head",n:"Emerald Wizard Cap of Second Opinions",    rar:"rare",                bonus:.03, base:"h4", tint:{"#3b2a8a":"#1f5a3a","#4b35a8":"#2a7a4e","#5b45c0":"#3a9460"}, d:"+3% XP"},
  {id:"h18",slot:"head",n:"Bone Skull Helm of Read Receipts",         rar:"legendary",           bonus:.05, base:"h14",tint:{"#b8223a":"#e6dcc6","#3a3150":"#5a4a32"}, mfx:{dmg:.03}, d:"+5% XP · +3% boss damage"},
  {id:"c13",slot:"cape",n:"Saffron Picnic Cape",                      rar:"common",   price:40,  bonus:0,   base:"c3", tint:{"#e8283c":"#d4a020"}, d:"Cosmetic · back"},
  {id:"c14",slot:"cape",n:"Ink-Black Cloak of Mysterious Absence",    rar:"rare",                bonus:.025,base:"c4", tint:{"#5b1f7a":"#1d1a22"}, d:"+2.5% XP"},
  {id:"c15",slot:"cape",n:"Silver Phoenix Mantle",                    rar:"legendary",           bonus:.045,base:"c5", tint:{"#ff7a1f":"#c9d3de","#ffb21f":"#eef2f8","#e8483c":"#8fa0b4"}, d:"+4.5% XP"},
  {id:"g13",slot:"gloves",n:"Garden Gloves of Weekend Plans",         rar:"common",   price:45,  bonus:.03, look:"rubber",    c:"#7fae5a",d:"+3% boss damage"},
  {id:"g14",slot:"gloves",n:"Archer's Gloves of Taking Aim",          rar:"uncommon",            bonus:.05, look:"fingerless",c:"#8a5a2a",d:"+5% boss damage"},
  {id:"g15",slot:"gloves",n:"Copper-Studded Gloves of Firm Opinions", rar:"rare",                bonus:.07, look:"studded",   c:"#a8622a",d:"+7% boss damage"},
  {id:"g16",slot:"gloves",n:"Blackened Gauntlets of Quiet Quitting",  rar:"epic",                bonus:.10, look:"plate",     c:"#3a3330",d:"+10% boss damage"},
  {id:"b13",slot:"boots",n:"Wool Slippers of the Snow Day",           rar:"common",   price:40,  bonus:.04, hp:6,  look:"slipper",c:"#c9b48a",d:"4% faster movement speed · +6 max HP"},
  {id:"b14",slot:"boots",n:"Courier Sneakers of Same-Day Delivery",   rar:"uncommon",            bonus:.08, hp:9,  look:"sneaker",c:"#2f78d0",d:"8% faster movement speed · +9 max HP"},
  {id:"b15",slot:"boots",n:"Bronze Greaves of Holding the Line",      rar:"rare",                bonus:.13, hp:16, look:"greave", c:"#b8783a",d:"13% faster movement speed · +16 max HP"},
  {id:"b16",slot:"boots",n:"Starlit Seven-League Boots",              rar:"legendary",           bonus:.25, hp:28, look:"seven",  c:"#1f2a4a",d:"25% faster movement speed · +28 max HP"},
  {id:"r21",slot:"ring",n:"Tin Ring of Good Intentions",              rar:"common",   bonus:.013, fx:{xp:.02},           band:"#9aa0ad",gem:null,     d:"+2% XP"},
  {id:"r22",slot:"ring",n:"Garnet Signet of Saying No",               rar:"rare",     bonus:.054, fx:{armor:.08},        band:"#d4ad55",gem:"#8e1d2e",d:"Overdue damage −8%"},
  {id:"r23",slot:"ring",n:"Sapphire Band of Clear Skies",             rar:"epic",     bonus:.073, fx:{xp:.06},           band:"#dfe5ea",gem:"#2f5d9a",d:"+6% XP"},
  {id:"bt10",slot:"belt",n:"Pouch Belt of Snacks for Later",          rar:"rare",                bonus:0, belt:4, d:"4 hotbar slots"},
  /* ---- v3.29.0: workbench-only gear. Never in boxes, the shop, fusions, merchants or rivals' kit; made only from
     its own pattern on the Patterns tab (CRAFT_ONLY sets the cost). Each is a notch better than drops of its rarity. ---- */
  {id:"k1",slot:"weapon",n:"Scrap-Iron Hammer of Fix-It Saturdays",   rar:"common",   craft:true, bonus:.035,base:"w9", tint:{"#8a8f9c":"#6a5a4a","#5b5f6e":"#3a3028","#6b7383":"#7a5a3a"}, d:"+3.5% XP"},
  {id:"k2",slot:"gloves",n:"Patched Work Gloves of Odd Jobs",         rar:"common",   craft:true, bonus:.035,look:"wraps",     c:"#8a6a3a",d:"+3.5% boss damage"},
  {id:"k3",slot:"belt",n:"Hand-Stitched Tool Belt",                   rar:"common",   craft:true, bonus:0, belt:3, d:"3 hotbar slots"},
  {id:"k4",slot:"armor",n:"Riveted Jerkin of Weekend Projects",       rar:"uncommon", craft:true, bonus:.36, d:"Overdue damage −36%"},
  {id:"k5",slot:"boots",n:"Hobnail Boots of the Long Commute",        rar:"uncommon", craft:true, bonus:.095,hp:12, look:"work",  c:"#5a3920",d:"9.5% faster movement speed · +12 max HP"},
  {id:"k6",slot:"ring",n:"Copper Wire Ring, Hand-Bent",               rar:"uncommon", craft:true, bonus:.042,fx:{gold:.06},     band:"#c77b3a",gem:null,     d:"+6% gold"},
  {id:"k7",slot:"weapon",n:"Whetstone Rapier of Second Drafts",       rar:"rare",     craft:true, bonus:.09, base:"w15",tint:{"#d5d9e2":"#eef3fa","#d4ad55":"#c77b3a"}, mfx:{dmg:.03}, d:"+9% XP · +3% boss damage"},
  {id:"k8",slot:"head",n:"Tinker's Great Helm of Spare Parts",        rar:"rare",     craft:true, bonus:.04, base:"h12",tint:{"#9aa0ad":"#c77b3a","#7d8597":"#8a5a2a","#5a5670":"#5a3920","#ffe58a":"#e0a060","#c9a046":"#a8622a"}, d:"+4% XP"},
  {id:"k9",slot:"cape",n:"Oilcloth Cloak of Every Weather",           rar:"rare",     craft:true, bonus:.03, base:"c4", tint:{"#5b1f7a":"#4a4a2a"}, mfx:{armor:.05}, d:"+3% XP · overdue damage −5%"},
  {id:"k10",slot:"armor",n:"Forge-Blackened Plate of Overtime",       rar:"epic",     craft:true, bonus:.54, mfx:{dmg:.04}, d:"Overdue damage −54% · +4% boss damage"},
  {id:"k11",slot:"gloves",n:"Smith's Gauntlets of Many Hats",         rar:"epic",     craft:true, bonus:.12, look:"plate",     c:"#5a4e48",mfx:{xp:.03},d:"+12% boss damage · +3% XP"},
  {id:"k12",slot:"trinket",n:"Apprentice's Brass Medal",              rar:"epic",     craft:true, bonus:.043,look:"medal",  fx:{lv:3,rate:.5}, d:"Pet counts as +3 bond levels, bond grows 50% faster"},
  {id:"k13",slot:"weapon",n:"Starforged Greatsword of the Final Push",rar:"legendary",craft:true, bonus:.15, base:"w3", tint:{"#d5d9e2":"#2a3550","#5b5f6e":"#101626"}, mfx:{dmg:.08,gold:.04}, d:"+15% XP · +8% boss damage · +4% gold"},
  {id:"k14",slot:"boots",n:"Clockwork Striders",                      rar:"legendary",craft:true, bonus:.26, hp:32, look:"greave", c:"#b8783a",mfx:{xp:.03},d:"26% faster movement speed · +32 max HP · +3% XP"},
  {id:"k15",slot:"ring",n:"Signet of the Master Crafter",             rar:"legendary",craft:true, bonus:.084,fx:{xp:.05,gold:.10,dmg:.05},band:"#d4ad55",gem:"#e8954a",d:"+5% XP, +10% gold, +5% boss damage"},
  {id:"k16",slot:"weapon",n:"Anvilheart, the Hammer That Finishes",   rar:"magical",  craft:true, bonus:.18, base:"w9", magic:"ember", mfx:{dmg:.15,xp:.03}, d:"+18% XP · +15% boss damage · +3% XP",mnote:"The head glows like a forge that never banks. Every strike sounds like something getting done."},
  {id:"k17",slot:"armor",n:"Mantle-Plate of a Thousand Repairs",      rar:"magical",  craft:true, bonus:.62, magic:"radiant", mfx:{hp:30}, d:"Overdue damage −62% · +30 max HP",mnote:"Every dent was hammered out by hand. The seams shine where the gold went in."},
  /* ---- v3.31.0: weekly patterns. One of these is on the bench each week (WEEKLY_PATTERN), then it's gone until its turn comes round. ---- */
  {id:"q1",slot:"weapon",n:"Frostbitten Shovel of Snow Days",           rar:"rare",     craft:true,weekly:true,bonus:.09, base:"w4", tint:{"#9aa0ad":"#cfe3ea","#c9cdd6":"#ffffff"}, mfx:{hp:6},d:"+9% XP · +6 max HP"},
  {id:"q2",slot:"cape",n:"Harvest Shawl of Pumpkin Spice",              rar:"rare",     craft:true,weekly:true,bonus:.03, base:"c3", tint:{"#e8283c":"#c76a1f"}, mfx:{gold:.04},d:"+3% XP · +4% gold"},
  {id:"q3",slot:"gloves",n:"Conductor's Gloves of Perfect Downbeats",   rar:"epic",     craft:true,weekly:true,bonus:.11, look:"rubber",c:"#f6efdc",mfx:{xp:.03},d:"+11% boss damage · +3% XP"},
  {id:"q4",slot:"head",n:"Lantern Crown of Late Nights",                rar:"epic",     craft:true,weekly:true,bonus:.045,base:"h14",tint:{"#b8223a":"#d4ad55","#3a3150":"#2a2015"}, mfx:{dmg:.03},d:"+4.5% XP · +3% boss damage"},
  {id:"q5",slot:"boots",n:"Marching Boots of Eight-to-Five",            rar:"rare",     craft:true,weekly:true,bonus:.14, hp:16,look:"work",c:"#1f2a4a",d:"14% faster movement speed · +16 max HP"},
  {id:"q6",slot:"ring",n:"Metronome Ring, Always on the Beat",          rar:"epic",     craft:true,weekly:true,bonus:.075,fx:{xp:.04,dmg:.03},band:"#c9d3de",gem:"#b8223a",d:"+4% XP, +3% boss damage"},
  {id:"q7",slot:"armor",n:"Quilted Tabard of the Long Rehearsal",       rar:"epic",     craft:true,weekly:true,bonus:.52, mfx:{hp:10},d:"Overdue damage −52% · +10 max HP"},
  {id:"q8",slot:"weapon",n:"Baton of the Fermata",                      rar:"legendary",craft:true,weekly:true,bonus:.15, base:"w15",tint:{"#d5d9e2":"#f6efdc","#d4ad55":"#8a6a24"}, mfx:{dmg:.06,xp:.02},d:"+15% XP · +6% boss damage · +2% XP"},
  {id:"k18",slot:"belt",n:"Bottomless Apron of the Maker",            rar:"magical",  craft:true, bonus:0, belt:6, heal:.75, magic:"radiant", mnote:"There is always one more pocket. Potions come out warm.", d:"6 hotbar slots · potions heal 75% more"}];

const SHOP = ITEMS.filter(i=>i.price);
/* Display tiers, lowest to highest: Common (white), Magic (blue), Rare (yellow), Epic (violet), Legendary (orange),
   Unique (gold). Internal keys stay as they were because box odds use them: uncommon shows as Magic, magical as Unique. */
const RARITY = {common:{n:"Common",dupe:30},uncommon:{n:"Magic",dupe:60},rare:{n:"Rare",dupe:120},epic:{n:"Epic",dupe:250},legendary:{n:"Legendary",dupe:500},magical:{n:"Unique",dupe:1000}};
/* Loot box odds are weights, not percentages. Duplicates of owned gear convert to gold at the rarity's dupe value. */
const BOXES = {
  bronze:   {n:"Bronze Box",    price:60,  odds:{gold:30,potion:15,cons:12,common:35,uncommon:15,rare:5},   gold:[25,60]},
  silver:   {n:"Silver Box",    price:180, odds:{gold:20,potion:10,cons:12,common:20,uncommon:30,rare:15,epic:5}, gold:[50,120]},
  gold:     {n:"Gold Box",                 odds:{gold:10,cons:10,uncommon:25,rare:35,epic:22,legendary:8,magical:2},          gold:[120,250]},
  legendary:{n:"Platinum Box",             odds:{rare:30,epic:45,legendary:25,magical:9},                             gold:[300,300]},
  /* Ultra-rare. Never sold. Always holds a Unique item you don't have yet (then Legendary, then a pile of gold) plus bonus gold. */
  celestial:{n:"Celestial Box",            odds:{magical:1},                                                         gold:[400,700]}};
const BOX_ORDER = ["celestial","legendary","gold","silver","bronze"];
const BOSSES = ["Baron Backlog","The Inbox Hydra","Lady Someday","Gorvak the Procrastinator","The Clutter Golem","Duke Deadline","The Sloth Wyrm","The Fog of Maybe"];
/* The deep ladder: Province, Country and Floor bosses come from here. Things that came back wrong,
   things stitched together from two bosses, and a few that were never anything else. */
const HORRORS = ["Baron Backlog, Exhumed","The Mother of Notifications","The Sloth Hydra","Lady Someday, Reanimated","The Hollow Manager",
  "The Gorvak-Golem Abomination","The Rotting Inbox Hydra","The Unread","Duke Someday, the Stitched Widow","The Clutter Golem, Unburied"];
/* Variants draw as an existing boss gone wrong: rot = the same creature, dead and still coming;
   mix = two bosses sewn down the middle. */
const BOSS_VARIANTS={"Baron Backlog, Exhumed":{rot:"Baron Backlog"},"The Rotting Inbox Hydra":{rot:"The Inbox Hydra"},
  "Lady Someday, Reanimated":{rot:"Lady Someday"},"The Clutter Golem, Unburied":{rot:"The Clutter Golem"},
  "The Sloth Hydra":{mix:["The Sloth Wyrm","The Inbox Hydra"]},"The Gorvak-Golem Abomination":{mix:["Gorvak the Procrastinator","The Clutter Golem"]},
  "Duke Someday, the Stitched Widow":{mix:["Duke Deadline","Lady Someday"]}};
function bossNameFor(floor,tier){return tier<3?BOSSES[((floor-1)*3+tier)%BOSSES.length]:HORRORS[((floor-1)*3+tier-3)%HORRORS.length];}
/* Pets: seven starters, three that only hatch from eggs. Passives scale with bond level (1–10). */
const PETS = {
  tortoise:  {n:"Shellback Tortoise", def:"Gravel",   starter:true, fx:L=>({hp:L*3,armor:L*.02}), passive:L=>`+${L*3} max HP, overdue damage −${L*2}%`,
              ab:"Shell Up", abd:"Blocks one night of overdue damage per floor", line:"Slow, steady and deeply unbothered by your deadlines."},
  owl:       {n:"Lantern Owl",        def:"Hoot",     starter:true, fx:L=>({xp:L*.01}),           passive:L=>`+${L}% XP`,
              ab:"Night Shift", abd:"+10% XP on quests finished after 8 p.m.", line:"Judges you silently. Mostly silently."},
  raccoon:   {n:"Bin Raccoon",        def:"Bandit",   starter:true, fx:L=>({gold:L*.02}),         passive:L=>`+${L*2}% gold`,
              ab:"Scavenge", abd:"Digs up a Bronze Box every 10 quests", line:"Has never paid for anything in its life."},
  slime:     {n:"Pocket Slime",       def:"Gloop",    starter:true, fx:L=>({hp:L*2,armor:L*.01}), passive:L=>`+${L*2} max HP, overdue damage −${L}%`,
              ab:"Absorb", abd:"Finishing a quest heals 4 extra HP", line:"Ate a key once. Still has it. Somewhere in there."},
  ferret:    {n:"Tunnel Ferret",      def:"Zip",      starter:true, fx:L=>({win:L*.005,gold:L*.01}),passive:L=>`+${L}% gold, accuracy window ${(L*.5).toFixed(1).replace(/\.0$/,"")}% wider`,
              ab:"Fetch", abd:"12% chance a finished quest turns up a potion, scroll or smoke bomb", line:"Steals your stuff, then proudly gives you someone else's."},
  gargoyle:  {n:"Gutter Gargoyle",    def:"Pebble",   starter:true, fx:L=>({dmg:L*.015}),        passive:L=>`+${(L*1.5).toFixed(1).replace(/\.0$/,"")}% boss damage`,
              ab:"Stone Watch", abd:"Mobs chasing you can't nip you", line:"Sits perfectly still all day. Judges the mobs all night."},
  wisp:      {n:"Lost Wisp",          def:"Flicker",  starter:true, fx:L=>({xp:L*.006,gold:L*.01}),passive:L=>`+${(L*.6).toFixed(1).replace(/\.0$/,"")}% XP, +${L}% gold`,
              ab:"Second Wind", abd:"Once per floor, a knockout leaves you at 1 HP instead", line:"Glows when it's happy. Flickers when you open your email."},
  mimic:     {n:"Pocket Mimic",       def:"Chompers", egg:true,     fx:L=>({dupe:L*.05}),         passive:L=>`Duplicates sell for +${L*5}%`,
              ab:"Hungry Lid", abd:"10% chance any box you open coughs up a bonus Bronze Box", line:"Looks like a treasure chest. Bites like a bad decision."},
  salamander:{n:"Ember Salamander",   def:"Cinder",   egg:true,     fx:L=>({dmg:L*.02}),          passive:L=>`+${L*2}% boss damage`,
              ab:"Kindling", abd:"Your first quest each day deals double boss damage", line:"Warm, wiggly and technically on fire."},
  bat:       {n:"Echo Bat",           def:"Squeak",   egg:true,     fx:L=>({win:L*.01}),          passive:L=>`Accuracy window ${L}% wider each side`,
              ab:"Echolocation", abd:"The accuracy bonus is +25% instead of +15%", line:"Hangs around. Literally."}};
const EGG_ODDS = {gold:.08, legendary:.20, celestial:.35};
/* Chance a Celestial Box is tucked inside another box */
const CELESTIAL_IN={gold:.02,legendary:.05};
const BOSS_TAG = {"Baron Backlog":"Hoarder of unread paperwork","The Inbox Hydra":"Answer one email, two more appear","Lady Someday":"Keeper of the eternal later",
  "Gorvak the Procrastinator":"Has been about to start since lunch","The Clutter Golem":"Built entirely from things you'll deal with later",
  "Duke Deadline":"His hands only move forward","The Sloth Wyrm":"Sleeps on a hoard of half-finished projects","The Fog of Maybe":"Feeds on vague intentions",
  "Baron Backlog, Exhumed":"Buried under his own paperwork. Dug himself out","The Mother of Notifications":"Every eye is a badge you never cleared",
  "The Sloth Hydra":"Three heads, all asleep, all hungry","Lady Someday, Reanimated":"Tomorrow came. She didn't stay dead",
  "The Hollow Manager":"Has no face. Has a lot of feedback","The Gorvak-Golem Abomination":"Sewn from a nap and a junk drawer",
  "The Rotting Inbox Hydra":"Each head is a thread nobody closed","The Unread":"Rises from everything you marked to read later",
  "Duke Someday, the Stitched Widow":"Half deadline, half later, all teeth","The Clutter Golem, Unburied":"Came back with more stuff"};
const XP_SLOTS = ["weapon","head","cape"]; // these slots' bonuses add XP; armor's reduces overdue damage
const SLOTS = [["head","Head","Bare head"],["armor","Body","Ratty T-shirt and jeans"],["weapon","Weapon","Bare fists"],["gloves","Hands","Bare hands"],["boots","Feet","Bare feet"],["belt","Belt","Old leather belt"],["cape","Back","Nothing"],["ring","Ring","Bare knuckles"],["trinket","Pet trinket","No trinket"]];
const POTION = {price:25, heal:40};
/* Consumables: drop from Bronze, Silver and Gold boxes, and the shop sells them. Used deliberately. */
const CONSUMABLES = {
  focus:{n:"Potion of Focus",    price:70, w:3, d:"Doubles the XP (and boss damage) of your next finished quest"},
  scroll:{n:"Scroll of Extension",price:45, w:4, d:"Pushes one quest's due date back 2 days with no penalty. Overdue quests move to 2 days from today"},
  smoke:{n:"Smoke Bomb",          price:40, w:3, d:"Skips one turn of a routine or habit. Its chain stays intact"},
  mana:{n:"Mana Potion",          price:100,w:2, d:"Restores 40 mana. Causes potion sickness"},
  antidote:{n:"Poison Antidote",  price:60, w:2, d:"Cures poison. Never causes potion sickness"}};
const bagN=k=>((player.bag||{})[k]||0);
function addBag(k,n){player.bag=Object.assign({},player.bag||{});player.bag[k]=(player.bag[k]||0)+n;}
/* Spare copies of gear you already own, kept instead of auto-sold when "Keep duplicates" is on. */
const spareN=id=>((player&&player.spare)||{})[id]||0;
function addSpare(id,n){player.spare=Object.assign({},player.spare||{});player.spare[id]=Math.max(0,(player.spare[id]||0)+n);if(!player.spare[id])delete player.spare[id];}
const dupeValue=it=>Math.round(RARITY[it.rar].dupe*(1+petFx(player).dupe));
/* Take one copy of an item out of your gear (a spare first). False if you don't have it. */
function takeItem(id){
  if(spareN(id)>0){addSpare(id,-1);return true;}
  if(!player.owned.includes(id))return false;
  player.owned=player.owned.filter(x=>x!==id);
  if(player.equipped)for(const k of Object.keys(player.equipped))if(player.equipped[k]===id){player.equipped=Object.assign({},player.equipped);delete player.equipped[k];}
  return true;
}
/* Receive one item: new gear joins your collection; a copy you already own is kept or sold, per your setting.
   Returns "new", "kept", or the gold it sold for. refund:true always keeps it (a cancelled trade coming home). */
function receiveItem(id,refund){const it=itemOf(id);if(!it)return null;
  if(!player.owned.includes(id)){player.owned=player.owned.concat(id);return "new";}
  if(player.keepDupes||refund){addSpare(id,1);if(!refund)dupeAsk(id,"kept");return "kept";}
  const g=dupeValue(it);player.gold+=g;dupeAsk(id,g);return g;}
/* Any duplicate loot (outside loot boxes, which ask in their own reveal): the announcer asks sell or keep.
   The "Keep duplicates" default is already applied; answering just switches it. Questions queue up one at a time. */
const dupeQ=[];
function dupeAsk(id,r){dupeQ.push({id,kept:r==="kept",g:r==="kept"?dupeValue(itemOf(id)):r});if(dupeQ.length===1)setTimeout(dupeShow,900);}
function dupeShow(){
  const q=dupeQ[0];if(!q)return;const it=itemOf(q.id);if(!it){dupeQ.shift();return dupeShow();}
  let el=$("dupeAsk");if(!el){el=document.createElement("div");el.id="dupeAsk";el.className="dupeask";el.setAttribute("role","dialog");el.setAttribute("aria-label","Duplicate item");document.body.appendChild(el);}
  const have=spareN(it.id)-(q.kept?1:0);
  el.innerHTML=`<div class="da-ico">${tierIcon(it.id,it.rar==="magical"?"legendary":it.rar)}</div>
    <div class="da-body"><div class="da-k rar-${it.rar}">${RARITY[it.rar].n} · duplicate</div><b>${esc(it.n)}</b>
      <div class="da-q">${esc(pick("dupeask",{gold:q.g}))}</div><div class="muted" style="font-size:14px">You already own one${have>0?` (plus ${have} spare${have===1?"":"s"})`:""}.</div>
      <div class="da-acts"><button class="btn gold sm" type="button" id="daSell">Sell · ${q.g}g</button><button class="btn sm" type="button" id="daKeep">Keep</button>${craftAccess()&&SALVAGE[it.rar]?`<button class="btn sm" type="button" id="daSalv">Salvage · ${matTxt(SALVAGE[it.rar])}</button>`:""}</div></div>`;
  el.classList.add("on");
  const done=sell=>{dupeQ.shift();
    if(sell&&q.kept&&spareN(it.id)>0){addSpare(it.id,-1);player.gold+=q.g;pushEvent(`Sold the duplicate ${it.n} for ${q.g} gold`);SFX.play("coin");}
    else if(!sell&&!q.kept&&player.gold>=q.g){player.gold-=q.g;addSpare(it.id,1);pushEvent(`Kept the duplicate ${it.n}`);}
    persist();render();
    toast(sell?`Sold the spare ${it.n} for ${q.g} gold.`:`Kept the spare ${it.n}. You have ${1+spareN(it.id)} now.`);
    el.classList.remove("on");setTimeout(()=>{if(dupeQ.length)dupeShow();else el.remove();},250);};
  $("daSell").onclick=()=>done(true);$("daKeep").onclick=()=>done(false);
  {const sv=$("daSalv");if(sv)sv.onclick=()=>{dupeQ.shift();if(!q.kept&&player.gold>=q.g){player.gold-=q.g;addSpare(it.id,1);}if(spareN(it.id)>0)salvage(it.id,true);
    persist();render();toast(`Salvaged the spare ${esc(it.n)}: ${matTxt(SALVAGE[it.rar])}.`);el.classList.remove("on");setTimeout(()=>{if(dupeQ.length)dupeShow();else el.remove();},250);};}
}
function sellSpare(id){const it=itemOf(id);if(!it||spareN(id)<1)return;const g=dupeValue(it);addSpare(id,-1);player.gold+=g;ui.invPin=null;persist();render();toast(`Sold a spare ${it.n} for ${g} gold.`);}
const BASE_HP = 100;
/* Each stat level above 1 adds a small, capped effect. */
/* ---------- Floor themes ----------
   Every floor rolls a theme that bends the rules for that week: one boon, one bane. The sequence is
   fixed per save (seeded), never repeats back to back, and the next floor's theme is teased in the
   finale episode. "The Lobby" is a neutral theme that never rolls on its own. */
const THEMES=[
  {id:"flooded", n:"The Flooded Floor",          boon:"All quests earn +20% XP",                       bane:"Overdue damage is doubled",                       flavor:"Ankle-deep water. Something just brushed your leg. Keep moving."},
  {id:"market",  n:"The Night Market",           boon:"Everything in the shop is half price",          bane:"Quests pay 25% less gold",                         flavor:"Stalls everywhere. Every vendor swears this price is a mistake."},
  {id:"fog",     n:"Fog of War",                 boon:"+15% boss damage",                              bane:"Boss HP is hidden",                                flavor:"You can't see the boss's health bar. Neither can the boss. It's nervous too."},
  {id:"speed",   n:"The Speedrun Sector",        boon:"Quests estimated at 30 min or less earn +30% XP",bane:"Quests estimated at 90 min or more earn 15% less XP",flavor:"A giant timer on the wall. Nobody knows what happens at zero."},
  {id:"goblins", n:"Loot Goblin Infestation",    boon:"Each quest has a 12% chance to drop a Bronze Box",bane:"20% fewer viewers. The goblins keep stealing cameras.",flavor:"Small, fast, and carrying things that aren't theirs. Some of them are yours now."},
  {id:"haunted", n:"The Haunted Halls",          boon:"Quests finished after 8 p.m. earn +25% XP",     bane:"Quests finished before noon earn 10% less XP",      flavor:"The ghosts only come out at night. So, apparently, does your motivation."},
  {id:"showcase",n:"Sponsor Showcase",           boon:"+50% viewers, and contracts pay +50% gold",     bane:"Quests pay 15% less gold. The sponsors take a cut.",flavor:"Every wall is an ad. Some of the ads are also walls."},
  {id:"arena",   n:"The Arena",                  boon:"+30% boss damage",                              bane:"Finishing quests doesn't heal you",                flavor:"A roaring crowd, sand on the floor, and no first-aid kit anywhere."},
  {id:"library", n:"The Silent Library",         boon:"Your accuracy bonus is doubled",                bane:"Claiming without entering the time costs 10% XP",  flavor:"Shh. Measure twice, claim once."},
  {id:"petday",  n:"Bring Your Pet to Work Day", boon:"Pet bond grows twice as fast",                  bane:"Pets sulk after 2 idle days instead of 3",         flavor:"Fur everywhere. Somebody's mimic ate the stapler."}];
const LOBBY={id:"lobby",n:"The Lobby",boon:"No special rules",bane:"None",flavor:"Beige. Very beige."};
const themeMemo={};
function themeFor(floor){
  const seed=(player.created||"crawl")+"|"+floor;if(themeMemo[seed])return themeMemo[seed];
  const prev=floor>1?themeFor(floor-1):null,r=srand("theme|"+seed);
  const pool=THEMES.filter(x=>x.id!==prev).map(x=>x.id);
  return themeMemo[seed]=pool[Math.floor(r()*pool.length)];
}
const themeById=id=>THEMES.find(x=>x.id===id)||(id==="lobby"?LOBBY:null);
function themeOf(p){p=p||player;return p.boss?themeById(p.boss.theme):null;}
function themeFx(p,t,actual){
  const z={xp:0,gold:0,dmg:0,overdue:1,price:1,view:0,regen:true,bond:1,sulk:3,accMul:1,loot:0,contract:0,fog:false};
  const th=themeOf(p);if(!th)return z;const h=new Date().getHours();
  switch(th.id){
    case "flooded":z.xp+=.2;z.overdue=2;break;
    case "market":z.price=.5;z.gold-=.25;break;
    case "fog":z.dmg+=.15;z.fog=true;break;
    case "speed":if(t&&t.est>0&&t.est<=30)z.xp+=.3;if(t&&t.est>=90)z.xp-=.15;break;
    case "goblins":z.loot=.12;z.view-=.2;break;
    case "haunted":if(t&&h>=20)z.xp+=.25;if(t&&h<12)z.xp-=.1;break;
    case "showcase":z.view+=.5;z.contract=.5;z.gold-=.15;break;
    case "arena":z.dmg+=.3;z.regen=false;break;
    case "library":z.accMul=2;if(t&&!(actual>0))z.xp-=.1;break;
    case "petday":z.bond=2;z.sulk=2;break;
  }
  return z;
}
/* Haggling: 1% off every in-game gold price per Charisma level above 1, up to 20% (stacks with floor sales).
   Real-world prizes are priced by the players themselves, so they're never discounted. */
const chaOff=p=>Math.min(.2,Math.max(0,lvlOf(p||player,"CHA")-1)*.01);
const priceOf=n=>Math.max(1,Math.round(n*themeFx(player).price*(1-chaOff(player))));
/* ---------- Floor theme dressing ----------
   Each theme repaints the whole page: its own palette, an ambient scene behind everything, and a banner
   under the tabs saying where you are. Purely cosmetic; the rules live in themeFx. */
/* grounds blended halfway toward the tarot table (v3.28.0), so a floor tints the table instead of replacing it */
const THEME_LOOK={
  flooded: {bg:"#090e12",panel:"#10171c",panel2:"#182126",line:"#283438",line2:"#425a5e",acc:"#8fb8c8",acc2:"#1f7fb0",glow:"rgba(143,184,200,.22)",icon:"🌊"},
  market:  {bg:"#110b07",panel:"#1c120c",panel2:"#281a12",line:"#422d1a",line2:"#724e2a",acc:"#ffb23f",acc2:"#e8283c",glow:"rgba(255,170,60,.22)",icon:"🏮"},
  fog:     {bg:"#0c0c0d",panel:"#161516",panel2:"#201e1e",line:"#33302e",line2:"#55504d",acc:"#c9d1e0",acc2:"#7d8597",glow:"rgba(200,210,230,.16)",icon:"🌫"},
  speed:   {bg:"#0c0908",panel:"#17100e",panel2:"#221614",line:"#3a251e",line2:"#6a3a2e",acc:"#ff3b3b",acc2:"#d4ad55",glow:"rgba(255,60,60,.2)",icon:"⏱"},
  goblins: {bg:"#0a0c07",panel:"#13160d",panel2:"#1c1e12",line:"#2f331e",line2:"#525c2e",acc:"#9bff4a",acc2:"#d4ad55",glow:"rgba(155,255,74,.18)",icon:"👺"},
  haunted: {bg:"#0b090c",panel:"#151118",panel2:"#1e1822",line:"#332a39",line2:"#5a4a66",acc:"#b48cff",acc2:"#7fd8ff",glow:"rgba(180,140,255,.2)",icon:"👻"},
  showcase:{bg:"#0e0b06",panel:"#18140a",panel2:"#231c10",line:"#3c3019",line2:"#725a26",acc:"#d4ad55",acc2:"#ff5fa8",glow:"rgba(212,173,85,.22)",icon:"✨"},
  arena:   {bg:"#100b07",panel:"#1b140c",panel2:"#261c12",line:"#42301c",line2:"#7a5a2e",acc:"#ff7a1f",acc2:"#e8c66a",glow:"rgba(255,122,31,.22)",icon:"⚔"},
  library: {bg:"#0d0a08",panel:"#18120c",panel2:"#221a12",line:"#3a2d1d",line2:"#644e32",acc:"#e8d8b0",acc2:"#3fae5a",glow:"rgba(232,216,176,.16)",icon:"📚"},
  petday:  {bg:"#0e090d",panel:"#1a1016",panel2:"#241820",line:"#3c2831",line2:"#724a5e",acc:"#ff8ad0",acc2:"#d4ad55",glow:"rgba(255,138,208,.2)",icon:"🐾"},
  lobby:   {bg:"#110f0c",panel:"#1a1712",panel2:"#242019",line:"#3a3226",line2:"#625641",acc:"#d8cfb8",acc2:"#a89c80",glow:"rgba(216,207,184,.12)",icon:"🛋"}};
function themeScene(id){
  const L=THEME_LOOK[id];if(!L)return "";const R=(a,b)=>a+Math.random()*(b-a),f=v=>v.toFixed(1);let s="";
  if(id==="flooded"){
    let b="";for(let i=0;i<16;i++)b+=`<i class="tf-bub" style="left:${f(R(0,100))}%;width:${f(R(4,12))}px;height:auto;animation-duration:${f(R(7,15))}s;animation-delay:-${f(R(0,15))}s"></i>`;
    s=`<div class="tf-caustic"></div><div class="tf-water"><svg viewBox="0 0 1200 60" preserveAspectRatio="none"><path class="tf-wave" d="M0 30 Q75 10 150 30 T300 30 T450 30 T600 30 T750 30 T900 30 T1050 30 T1200 30 T1350 30 T1500 30 T1650 30 T1800 30 T1950 30 T2100 30 T2250 30 T2400 30 L2400 60 L0 60 Z" fill="${L.acc2}" opacity=".45"/><path class="tf-wave b" d="M0 36 Q75 50 150 36 T300 36 T450 36 T600 36 T750 36 T900 36 T1050 36 T1200 36 T1350 36 T1500 36 T1650 36 T1800 36 T1950 36 T2100 36 T2250 36 T2400 36 L2400 60 L0 60 Z" fill="#0d4a6a" opacity=".6"/></svg></div>${b}`;}
  if(id==="market"){let l="";for(let i=0;i<14;i++){const x=40+i*80,y=34+Math.sin(i/13*Math.PI)*36;l+=`<g class="tf-lan" style="animation-delay:-${f(R(0,3))}s"><line x1="${x}" y1="${y-10}" x2="${x}" y2="${y}" stroke="#2a1608" stroke-width="2"/><ellipse cx="${x}" cy="${y+12}" rx="18" ry="20" fill="${["#ff4d2e","#ffb23f","#e8283c","#ff7a1f"][i%4]}" opacity=".18"/><rect x="${x-8}" y="${y}" width="16" height="22" rx="6" fill="${["#ff4d2e","#ffb23f","#e8283c","#ff7a1f"][i%4]}" stroke="#2a1608" stroke-width="2"/><line x1="${x-8}" y1="${y+11}" x2="${x+8}" y2="${y+11}" stroke="#2a1608" stroke-width="1.4"/></g>`;}
    s=`<svg class="tf-top" viewBox="0 0 1200 110" preserveAspectRatio="xMidYMin slice"><path d="M0 26 Q600 90 1200 26" fill="none" stroke="#2a1608" stroke-width="3"/>${l}</svg><div class="tf-glowfloor"></div>`;}
  if(id==="fog")s=[0,1,2,3].map(i=>`<div class="tf-fog" style="top:${12+i*22}%;animation-duration:${50+i*17}s;animation-delay:-${i*13}s;opacity:${(.18+i%2*.08).toFixed(2)}"></div>`).join("");
  if(id==="speed"){let l="";for(let i=0;i<14;i++)l+=`<i class="tf-streak" style="top:${f(R(0,100))}%;width:${f(R(80,260))}px;animation-duration:${f(R(1.2,2.6))}s;animation-delay:-${f(R(0,3))}s"></i>`;
    s=`<div class="tf-check top"></div><div class="tf-check bot"></div><div class="tf-clock">00:00</div>${l}`;}
  if(id==="goblins"){let e="";for(let i=0;i<12;i++)e+=`<i class="tf-eyes" style="left:${f(R(2,94))}%;top:${f(R(8,92))}%;animation-delay:-${f(R(0,7))}s;animation-duration:${f(R(5,9))}s"><b></b><b></b></i>`;
    let p="";for(let i=0;i<10;i++)p+=`<i class="tf-paw g" style="left:${f(4+i*9.5)}%;top:${f(82+Math.sin(i)*6)}%;transform:rotate(${f(R(60,120))}deg)"></i>`;s=e+p;}
  if(id==="haunted"){let g="";for(let i=0;i<7;i++)g+=`<svg class="tf-ghost" style="left:${f(R(0,92))}%;animation-duration:${f(R(18,30))}s;animation-delay:-${f(R(0,30))}s;width:${f(R(40,80))}px" viewBox="0 0 40 50"><path d="M20 2 Q36 2 36 22 L36 46 L31 41 L26 47 L20 41 L14 47 L9 41 L4 46 L4 22 Q4 2 20 2 Z" fill="#e8e2ff"/><ellipse cx="14" cy="20" rx="3" ry="4.4" fill="#1b1530"/><ellipse cx="26" cy="20" rx="3" ry="4.4" fill="#1b1530"/><ellipse cx="20" cy="31" rx="3.4" ry="4" fill="#1b1530"/></svg>`;
    const web=`<svg viewBox="0 0 120 120"><g fill="none" stroke="#cfc6ff" stroke-width="1.2" opacity=".55"><path d="M0 0 L120 120 M0 0 L120 40 M0 0 L40 120 M0 0 L120 0 M0 0 L0 120"/><path d="M0 30 Q16 22 22 22 Q24 12 30 0 M0 60 Q32 44 44 44 Q48 24 60 0 M0 90 Q48 66 66 66 Q72 36 90 0"/></g></svg>`;
    s=`<div class="tf-moon"></div><div class="tf-web l">${web}</div><div class="tf-web r">${web}</div>${g}`;}
  if(id==="showcase"){let sp="";for(let i=0;i<20;i++)sp+=`<i class="tf-spark" style="left:${f(R(0,100))}%;top:${f(R(0,100))}%;animation-delay:-${f(R(0,3))}s"></i>`;
    s=`<div class="tf-spot l"></div><div class="tf-spot r"></div>${sp}`;}
  if(id==="arena"){let c="";for(let i=0;i<40;i++)c+=`<i class="tf-head" style="left:${f(i*2.5+R(-1,1))}%;animation-delay:-${f(R(0,2))}s;height:${f(R(22,34))}px"></i>`;
    s=`<div class="tf-sand"></div><div class="tf-crowd">${c}</div><div class="tf-torch l"></div><div class="tf-torch r"></div>`;}
  if(id==="library"){const shelf=side=>{let b="";for(let r=0;r<7;r++){let x=4;for(let k=0;k<9&&x<110;k++){const w=R(6,12),h=R(34,52);b+=`<rect x="${f(x)}" y="${f(r*70+64-h)}" width="${f(w)}" height="${f(h)}" fill="${["#6a2a22","#2a4a6a","#3a5a2a","#6a5a2a","#4a2a5a"][(k+r)%5]}" stroke="#120c06" stroke-width="1.2"/>`;x+=w+1;}b+=`<rect x="0" y="${r*70+64}" width="120" height="6" fill="#3a2614"/>`;}
      return `<svg class="tf-shelf ${side}" viewBox="0 0 120 490" preserveAspectRatio="xMidYMin slice">${b}</svg>`;};
    let d="";for(let i=0;i<24;i++)d+=`<i class="tf-dust" style="left:${f(R(0,100))}%;top:${f(R(0,100))}%;animation-duration:${f(R(9,18))}s;animation-delay:-${f(R(0,18))}s"></i>`;s=shelf("l")+shelf("r")+d;}
  if(id==="petday"){let p="";for(let i=0;i<18;i++)p+=`<i class="tf-paw" style="left:${f(R(0,96))}%;top:${f(R(0,96))}%;transform:rotate(${f(R(-40,40))}deg)"></i>`;
    let h="";for(let i=0;i<9;i++)h+=`<i class="tf-heart" style="left:${f(R(0,96))}%;animation-duration:${f(R(10,18))}s;animation-delay:-${f(R(0,18))}s"></i>`;s=p+h;}
  return s;
}
function renderTheme(){
  const th=playerExists?themeOf():null,id=th?th.id:"",root=document.documentElement,fx=$("themeFx"),bn=$("floorBanner");
  if(root.dataset.theme!==id){
    root.dataset.theme=id;const L=THEME_LOOK[id];
    const lt=prefs.mode==="light";
    for(const [k,v] of [["--bg","bg"],["--panel","panel"],["--panel-2","panel2"],["--line","line"],["--line-2","line2"],["--th-acc","acc"],["--th-acc2","acc2"],["--th-glow","glow"]])
      {if(L&&!(lt&&!k.startsWith("--th")))root.style.setProperty(k,L[v]);else root.style.removeProperty(k);}
    if(fx)fx.innerHTML=L?themeScene(id):"";
    const mt=document.querySelector('meta[name="theme-color"]');if(mt&&L&&!lt)mt.setAttribute("content",L.bg);
  }
  if(!bn)return;
  if(!th||!player.boss){bn.hidden=true;bn.innerHTML="";return;}
  /* A one-line strip: tap it for the details, ✕ hides it for the rest of this floor (tap the floor name in the header,
     or the small "▸ Floor theme" chip on phones, to bring it back). On phones it only shows on the Quests tab (see CSS). */
  const L=THEME_LOOK[id]||THEME_LOOK.lobby,b=player.boss,open=prefs.bannerOpen===b.week,gone=prefs.bannerHide===b.week;
  const fl=$("floorNo");if(fl){fl.classList.toggle("fb-restore",gone);fl.title=gone?"Show this floor's theme":"";fl.onclick=gone?()=>{prefs.bannerHide=null;savePrefs();renderTheme();}:null;}
  if(gone){const gk="gone|"+id+"|"+b.floor;if(bn.dataset.k===gk&&!bn.hidden)return;bn.dataset.k=gk;bn.hidden=false;
    bn.className="floorbanner fb-gone tb-"+id;
    bn.innerHTML=`<button type="button" class="fb-back" id="fbBack" title="Show this floor's theme"><span aria-hidden="true">${L.icon}</span>▸ Floor theme</button>`;
    $("fbBack").onclick=()=>{prefs.bannerHide=null;savePrefs();renderTheme();const t=$("fbToggle");if(t)t.focus();};return;}
  const key=[id,b.floor,open].join("|");if(bn.dataset.k===key&&!bn.hidden)return;bn.dataset.k=key;bn.hidden=false;
  bn.className="floorbanner tb-"+id+(open?" open":"");
  bn.innerHTML=`<button type="button" class="fb-row" id="fbToggle" aria-expanded="${open}" title="${open?"Hide the details":"This floor's theme: tap for details"}">
      <span class="fb-ic" aria-hidden="true">${L.icon}</span><span class="fb-n">Floor ${b.floor}: ${esc(th.n)}</span>
      ${open?"":`<span class="fb-mini" aria-hidden="true"><b class="boon">▲</b><b class="bane">▼</b></span>`}<span class="fb-chev" aria-hidden="true">▾</span></button>
    <button type="button" class="fb-x" id="fbHide" aria-label="Hide the floor theme for this floor" title="Hide for this floor">✕</button>
    ${open?`<div class="fb-more"><div class="fb-f">${esc(th.flavor)}</div><div class="fb-rules"><span class="boon">▲ ${esc(th.boon)}</span><span class="bane">▼ ${esc(th.bane)}</span></div></div>`:""}`;
  $("fbToggle").onclick=()=>{prefs.bannerOpen=open?null:b.week;savePrefs();renderTheme();const t=$("fbToggle");if(t)t.focus();};
  $("fbHide").onclick=()=>{prefs.bannerHide=b.week;prefs.bannerOpen=null;savePrefs();renderTheme();toast(innerWidth<=860?"Floor theme hidden for this floor. Tap “▸ Floor theme” to bring it back.":"Floor theme hidden for this floor. Tap the floor name at the top to bring it back.");};
}

/* ---------- Races and classes (chosen once, on Floor 3) ----------
   All original. A race shifts stat levels and adds a quirk; a class is a perk tied to how you work. */
const RACES=[
  {id:"goblin",n:"Goblin Accountant",line:"Small, green and alarmingly good with receipts.",mods:{CHA:2,INT:1,CON:-1},q:"Skim",qd:"+25% gold from loot-box gold rolls"},
  {id:"ogre",  n:"Half-Ogre",        line:"Half ogre. The other half is also mostly ogre.",mods:{STR:2,CON:1,DEX:-1},q:"Overkill",qd:"Raid boss quests deal +25% boss damage"},
  {id:"shroom",n:"Mushroom Folk",    line:"Thrives in damp, dark, neglected places. Like your inbox.",mods:{CON:2,INT:1,STR:-1},q:"Regrowth",qd:"Heal 4 extra HP for every finished quest"},
  {id:"elf",   n:"Lantern Elf",      line:"Glows faintly. Judges loudly.",mods:{DEX:2,CHA:1,CON:-1},q:"Keen Eye",qd:"Accuracy bonus is worth 5% more XP"},
  {id:"rat",   n:"Rat-Kin",          line:"Fast, scrappy, never met a crumb it didn't finish.",mods:{DEX:2,STR:1,CHA:-1},q:"Scurry",qd:"Trash mob and Grunt quests earn +20% XP"},
  {id:"golem", n:"Clockwork Golem",  line:"Wind it up, point it at chores, walk away.",mods:{INT:2,CON:1,CHA:-1},q:"Routine",qd:"Routines and habits earn +15% XP"},
  {id:"imp",   n:"Imp",              line:"Born for the camera. Unfortunately.",mods:{CHA:2,DEX:1,INT:-1},q:"Showboat",qd:"+25% viewers from everything you finish"},
  {id:"troll", n:"Bog Troll",        line:"Thick skin. Thicker skull.",mods:{CON:3,INT:-1},q:"Thick Hide",qd:"Overdue damage −20%"},
  {id:"hollow",n:"Hollow",           line:"A skeleton with a to-do list and nowhere to sleep.",mods:{STR:1,INT:1,DEX:1,CON:-2},q:"Sleepless",qd:"Quests finished before 8 a.m. or after 10 p.m. earn +15% XP"}];
const CLASSES=[
  {id:"berserker",n:"Errand Berserker",  line:"Momentum is a weapon.",perk:"Each quest finished within 30 minutes of the last adds +5% XP, stacking to +25%"},
  {id:"necro",    n:"Inbox Necromancer", line:"Nothing on your list stays dead. Unfortunately.",perk:"Overdue quests earn +30% XP when you finally clear them"},
  {id:"monk",     n:"Early Bird Monk",   line:"Up before the dungeon. Insufferable about it.",perk:"Your first quest each day earns +40% XP"},
  {id:"rogue",    n:"Sprint Rogue",      line:"In, out, gone.",perk:"Quests estimated at 15 minutes or less earn +30% gold"},
  {id:"paladin",  n:"Marathon Paladin",  line:"Slow, steady, absolutely relentless.",perk:"Quests estimated at 90 minutes or more earn +20% XP and deal +20% boss damage"},
  {id:"warlock",  n:"Schedule Warlock",  line:"Bound by blood contract to the calendar.",perk:"Quests with a due date earn +20% XP when finished on time"},
  {id:"druid",    n:"Chore Druid",       line:"One with the eternal cycle of dishes.",perk:"Routines and habits on a chain of 3 or more earn +20% XP"},
  {id:"ranger",   n:"Precision Ranger",  line:"Calls the shot. Makes the shot.",perk:"Your accuracy bonus is doubled"},
  {id:"hunter",   n:"Bounty Hunter",     line:"Will work for gold. Specifically gold.",perk:"Safe-room bounties and sponsor contracts pay +50% gold"},
  {id:"bard",     n:"Showrunner Bard",   line:"The crawl is content. You are the content.",perk:"+40% viewers, and sponsor contracts only risk half the stake"},
  {id:"cleric",   n:"Steady Cleric",     line:"Patches everyone up. Mostly yourself.",perk:"Overdue damage −30% and 3 extra HP for every finished quest"}];
/* Staying human: always offered next to the 3 race cards. You pick two stats for +1 each (player.hmods), no penalties,
   and the Adaptable quirk. Humans keep the look you built; every other race reshapes it (RACE_LOOK). */
const HUMAN={id:"human",n:"Human",line:"Stayed exactly as you were. Bold, in a room full of goblins.",mods:{},q:"Adaptable",qd:"+10% XP on a quest whose stat you haven't finished a quest in for 7 days"};
const RACE_ALL=[...RACES,HUMAN];
const raceOf=p=>RACE_ALL.find(x=>x.id===(p||player).race)||null;
/* Your character as a tarot card (v3.29.0): the level as a Roman numeral, the card named for your race and class
   ("The Orc Bard"), or your title before Floor 3. */
function roman(n){n=Math.max(1,Math.floor(n||1));const t=[[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];let o="";for(const [v,r] of t)while(n>=v){o+=r;n-=v;}return o;}
function cardName(p,L){let r=null,c=null;try{r=raceOf(p);c=classOf(p);}catch(e){}
  if(r||c)return "The "+[r&&r.n,c&&c.n].filter(Boolean).join(" ");return "The "+titleFor(L||1);}
const classOf=p=>CLASSES.find(x=>x.id===(p||player).cls)||null;
const raceMod=(p,k)=>{p=p||player;if(p.race==="human")return (p.hmods||{})[k]||0;const r=raceOf(p);return r&&r.mods[k]||0;};
const raceMods=p=>{p=p||player;return p.race==="human"?(p.hmods||{}):(raceOf(p)||{mods:{}}).mods;};
/* What your race and class do to your look, for avatarSVG (eq.race / eq.cls). */
const rcLook=p=>{p=p||player;return {race:p.race||null,cls:p.cls||null};};
/* Every race and class effect in one place. Pass a quest for the per-quest ones. */
function rcFx(p,t){
  p=p||player;const z={xp:0,gold:0,accMul:1,accAdd:0,dmg:0,hp:0,view:0,armor:0,boxGold:0,bounty:0,stake:1};
  const r=p.race,c=p.cls,h=new Date().getHours(),td=today();
  if(r==="goblin")z.boxGold=.25;if(r==="imp")z.view+=.25;if(r==="troll")z.armor+=.2;if(r==="shroom")z.hp+=4;if(r==="elf")z.accAdd=.05;
  if(c==="hunter")z.bounty=.5;if(c==="bard"){z.view+=.4;z.stake=.5;}if(c==="cleric"){z.armor+=.3;z.hp+=3;}if(c==="ranger")z.accMul=2;
  if(t){
    if(r==="ogre"&&t.effort===5)z.dmg+=.25;
    if(r==="rat"&&t.effort<=2)z.xp+=.2;
    if(r==="golem"&&t.rec)z.xp+=.15;
    if(r==="hollow"&&(h<8||h>=22))z.xp+=.15;
    if(r==="human"&&t.stat&&p===player){const wk=Date.now()-7*864e5;if(!tasks.some(x=>x!==t&&x.id!==t.id&&x.done&&x.stat===t.stat&&(x.doneAt||0)>wk))z.xp+=.1;}
    if(c==="berserker"&&p.rush&&Date.now()-p.rush.at<18e5)z.xp+=.05*Math.min(5,p.rush.n);
    if(c==="necro"&&isLate(t,td))z.xp+=.3;
    if(c==="monk"&&p.lastDoneDate!==td)z.xp+=.4;
    if(c==="rogue"&&t.est>0&&t.est<=15)z.gold+=.3;
    if(c==="paladin"&&t.est>=90){z.xp+=.2;z.dmg+=.2;}
    if(c==="warlock"&&t.due&&t.due>=td)z.xp+=.2;
    if(c==="druid"&&t.rec&&(t.chain||0)>=2)z.xp+=.2;
  }
  return z;
}
const lvlOf=(p,k)=>Math.max(1,statLevel(((p||player).stats||{})[k]||0)+raceMod(p,k));
function statFx(p){const L=k=>lvlOf(p,k)-1;return {dmg:Math.min(.30,L("STR")*.02),xp:Math.min(.15,L("INT")*.01),hp:Math.min(75,L("CON")*5),win:Math.min(.20,L("DEX")*.02),cha:Math.min(.30,L("CHA")*.02)};}
const bondLevel=b=>Math.min(10,1+Math.floor(Math.sqrt((b||0)/40)));
/* A pet sulks (bonuses paused) after three days without a finished quest. */
function petSulking(p){p=p||player;if(p.quarters&&(p.quarters.up||{}).bath)return false;let half=false;try{half=p===player&&qtLvl("bath")===.5;}catch(e){}
  return !!p.lastDoneDate&&daysBetween(p.lastDoneDate,today())>=themeFx(p).sulk*(half?2:1);}
function activePet(p){p=p||player;const k=p.pet;return k&&p.pets&&p.pets[k]&&PETS[k]?Object.assign({key:k},p.pets[k]):null;}
/* The trinket your pet wears: extra effective bond levels (lv) and faster bond growth (rate). */
function trinketFx(p){p=p||player;const z={lv:0,rate:0,item:null};if(!p||!p.owned)return z;
  const id=wearing(p).trinket,it=id&&ITEMS.find(i=>i.id===id);if(!it||!activePet(p))return z;
  return {lv:it.fx.lv||0,rate:it.fx.rate||0,item:it};}
const petLevel=(p,a)=>Math.min(13,bondLevel(a.bond)+trinketFx(p).lv);
function petFx(p){
  p=p||player;const z={hp:0,xp:0,dmg:0,win:0,gold:0,dupe:0,armor:0,ability:null};
  const a=activePet(p);if(!a||petSulking(p))return z;
  return Object.assign(z,PETS[a.key].fx(petLevel(p,a)),{ability:a.key});
}
const maxHp=p=>BASE_HP+statFx(p).hp+petFx(p).hp+gearFx(p).hp;
function fxText(k,p){const f=statFx(p);return {STR:`+${Math.round(f.dmg*100)}% boss damage`,INT:`+${Math.round(f.xp*100)}% XP`,CON:`+${f.hp} max HP`,DEX:`+${Math.round(f.win*100)}% wider accuracy window`,CHA:`+${Math.round(f.cha*100)}% gold, more viewers`}[k]+(k==="INT"?`, mana refills ${manaRate(p)}/hr`:k==="CHA"&&chaOff(p)?`, ${Math.round(chaOff(p)*100)}% off in shops`:"");}

const need = L => Math.round(60*Math.pow(L,1.5));
function levelInfo(total){let L=1,rem=total;while(rem>=need(L)){rem-=need(L);L++;}return {L,into:rem,need:need(L)};}
const titleFor = L => TITLES.reduce((t,[l,n])=>L>=l?n:t,"Fresh Meat");
const statLevel = xp => Math.floor(Math.sqrt(xp/25))+1;
const statProg = xp => {const l=statLevel(xp);const a=25*(l-1)**2,b=25*l*l;return (xp-a)/(b-a);};
/* Bonuses come from your best gear in each slot, whatever the avatar wears, so dressing for looks never costs XP. */
function bestOwned(p,slot){let best=null;for(const it of ITEMS){if(it.slot===slot&&p.owned.includes(it.id)&&(!best||bonusOf(it,p)>bonusOf(best,p)))best=it;}return best;}
/* What the avatar wears: the player's choice per slot, or the best owned item when they haven't chosen. */
function wearing(p){
  const eq=p.equipped||{};const out={};
  for(const [slot] of SLOTS){
    if(Object.prototype.hasOwnProperty.call(eq,slot)){const id=eq[slot];out[slot]=id&&p.owned.includes(id)?id:null;}
    else{const b=(slot==="belt"?bestBelt(p):bestOwned(p,slot))||ITEMS.find(i=>i.slot===slot&&p.owned.includes(i.id));out[slot]=b?b.id:null;}
  }
  return out;
}
/* Extra effects from gear: the ring you're wearing, plus the magic modifier on your best item in each slot. */
/* Maker's set (v3.31.0): workbench-only pieces you're wearing (the active one in each slot, plus ring and belt).
   3 pieces: +5% XP. 5 pieces: also +5% boss damage. */
function makerPieces(p){p=p||player;if(!p||!p.owned)return 0;const w=wearing(p);
  return ["weapon","armor","head","cape","gloves","boots","ring","belt","trinket"].filter(s=>{const id=w[s];const it=id&&ITEMS.find(i=>i.id===id);return it&&it.craft;}).length;}
function gearFx(p){
  p=p||player;const z={xp:0,gold:0,dmg:0,hp:0,armor:0,win:0};if(!p||!p.owned)return z;
  const add=f=>{if(f)for(const k in f)z[k]=(z[k]||0)+f[k];};
  const rid=wearing(p).ring,r=rid&&ITEMS.find(i=>i.id===rid);if(r)add(r.fx);
  for(const slot of ["weapon","armor","head","cape","gloves","boots"]){const b=bestOwned(p,slot);if(b)add(b.mfx);}
  const gl=bestOwned(p,"gloves");if(gl)z.dmg+=bonusOf(gl,p);
  {const n=makerPieces(p);if(n>=3)z.xp+=.05;if(n>=5)z.dmg+=.05;z.maker=n;} // Maker's set (v3.31.0)
  const bt=bestOwned(p,"boots");if(bt){z.hp+=hpOf(bt,p);z.spd=bonusOf(bt,p);}
  return z;
}
const baseXp = t => EFFORT[t.effort].xp + Math.round(Math.min(240,Math.max(5,+t.est||0))/3);
function streakAfter(p){const td=today();if(p.lastDoneDate===td)return p.streak||1;if(p.lastDoneDate===addDays(td,-1))return (p.streak||0)+1;return 1;}
function rewardFor(p,t,actual){
  const s=streakAfter(p);
  const streakB=Math.min(s-1,5)*.05;
  const gx=gearFx(p);
  const weaponB=XP_SLOTS.reduce((s,slot)=>{const b=bestOwned(p,slot);return s+bonusOf(b,p);},0)+gx.xp;
  // Accuracy bonus: landing within 20% under or 25% over your estimate. Padding or rushing doesn't pay.
  const fx=statFx(p),pf=petFx(p);
  const ratio=actual>0&&t.est>0?actual/t.est:null;
  const win=fx.win+pf.win+gx.win;
  const onTarget=ratio!=null&&ratio>=.8-win&&ratio<=1.25+win;
  const night=pf.ability==="owl"&&new Date().getHours()>=20?.10:0;
  const rc=rcFx(p,t),tf=themeFx(p,t,actual);
  const accB=((pf.ability==="bat"?.25:.15)*rc.accMul+rc.accAdd)*tf.accMul;
  const strag=straggling(p)?.10:0;
  const partyB=partyBuffOn(p)?PARTY_BUFF:0;
  let au={xp:0,gold:0};if(p===player)try{au=auraFx(t,onTarget);}catch(e){}
  let gx2=0;if(p===player)try{gx2=godXp(t);}catch(e){}
  let qx=0;try{qx=qtXp(p,t);}catch(e){}
  const mult=Math.max(.1,1+streakB+weaponB+fx.xp+pf.xp+night+rc.xp+tf.xp+partyB+au.xp+gx2+qx-strag+(onTarget?accB:0));
  const xp=Math.round(baseXp(t)*mult*(p.focused?2:1));
  return {xp,focused:!!p.focused,gold:Math.max(0,Math.floor(xp/4*(1+fx.cha+pf.gold+rc.gold+tf.gold+gx.gold+au.gold))),rcB:rc.xp,themeB:tf.xp,partyB,streak:s,streakB,weaponB,statB:fx.xp,petB:pf.xp+night,accB,onTarget,ratio};
}

/* ---------- Achievements ---------- */
/* test(p) checks saved state; ev names an event passed to checkAch at the moment it happens. */
/* Counters behind the long-tail achievements. Lives on the player so it syncs and undoes with everything else. */
const C=(p,k)=>((p&&p.cnt)||{})[k]||0;
function bump(k,n){if(!player)return;player.cnt=Object.assign({},player.cnt||{});player.cnt[k]=(player.cnt[k]||0)+(n===undefined?1:n);}
const ACH = [
  {id:"gift1",  n:"Regifter",                     how:"Give an item to a party member",        gold:25,         test:p=>C(p,"giftsOut")>=1,
   line:"You gave away loot. On camera. The audience is confused but supportive."},
  {id:"giftin1",n:"Hand-Me-Down",                 how:"Receive a gift or trade from a party member",gold:25,     test:p=>C(p,"giftsIn")>=1,
   line:"Someone in your party thought of you. Or needed the backpack space."},
  {id:"trade3", n:"Barter Economy",               how:"Complete 3 trades",                     box:"silver",    test:p=>C(p,"trades")>=3,
   line:"Three trades. Somebody call the dungeon's tax office."},
  {id:"gloved", n:"Hands Off",                    how:"Wear a pair of gloves",                 gold:15,         test:p=>!!wearing(p).gloves,
   line:"Your knuckles thank you. Your enemies don't."},
  {id:"faith1", n:"Somebody Up There",            how:"Worship a god",                         gold:25,         test:p=>C(p,"worship")>=1,
   line:"You picked a god. A board of directors somewhere just picked you."},
  {id:"chosen1",n:"Chosen One (Terms Apply)",     how:"Reach Chosen favor with a god",         box:"gold",      test:p=>C(p,"chosen")>=1,
   line:"Your god loves you. Their sponsor loves your engagement metrics even more."},
  {id:"heretic",n:"Heretic",                      how:"Renounce a god",                        gold:10,         test:p=>C(p,"renounced")>=1,
   line:"You walked out on a god. The god is taking it personally. Very personally."},
  {id:"smite5", n:"Lightning Rod",                how:"Get smitten 5 times",                   box:"bronze",    test:p=>C(p,"smites")>=5,
   line:"Five smites. At this point the clouds follow you around."},
  {id:"chat1",  n:"Comms Check",                  how:"Send a message in party chat",          gold:10,         test:p=>C(p,"chats")>=1,
   line:"Is this thing on? It is. Everyone can hear you. Forever."},
  {id:"regroup",n:"Found You",                    how:"Share a room with a crewmate on the raid floor", gold:25, test:p=>C(p,"regroups")>=1,
   line:"You found each other in a maze. The producers had money on 'never'."},
  {id:"mob25",  n:"Pest Control",                 how:"Kill 25 mobs",                          box:"bronze",    test:p=>C(p,"mobKills")>=25,
   line:"Twenty-five small things, flattened. The cleaning crew has started following you around."},
  {id:"mob100", n:"Exterminator",                 how:"Kill 100 mobs",                         box:"silver",    test:p=>C(p,"mobKills")>=100,
   line:"A hundred mobs. The local rat population has filed a formal complaint."},
  {id:"pack10", n:"Pack Hunter",                  how:"Wipe out 10 mob packs",                 box:"silver",    test:p=>C(p,"packKills")>=10,
   line:"Ten packs. They've started warning each other about you in the group chat."},
  {id:"partyup",n:"Strength in Numbers",         how:"Start or join a party",                 box:"bronze",    ev:"partyjoin",
   line:"You've formed a party. The producers love a group dynamic. Mostly for the drama."},
  {id:"raid1",  n:"Raid Night",                   how:"Help defeat a weekly party boss",       gold:50,         ev:"partyraid",
   line:"Teamwork. Disgusting. The audience can't look away."},
  {id:"cheer10",n:"Hype Crew",                    how:"Cheer 10 party moments",                gold:25,         test:p=>C(p,"cheers")>=10,
   line:"You clap for other people's wins. The System has flagged this as suspicious behavior."},
  {id:"buff7",  n:"Nobody Left Behind",           how:"Start 7 days with the party buff",      box:"silver",    test:p=>C(p,"pbuffs")>=7,
   line:"Seven days where everyone showed up. Statistically, one of you is lying."},
  {id:"first",  n:"First Blood (Probably Yours)", how:"Complete your first quest",            box:"bronze",    test:p=>(p.doneCount||0)>=1,
   line:"You did a thing. One thing. The bar was on the floor and you stepped over it."},
  {id:"ten",    n:"Background Extra",             how:"Complete 10 quests",                   box:"silver",    test:p=>(p.doneCount||0)>=10,
   line:"Ten quests. The audience has promoted you from background extra to background extra with a line."},
  {id:"fifty",  n:"Ratings Bump",                 how:"Complete 50 quests",                   box:"gold",      test:p=>(p.doneCount||0)>=50,
   line:"Fifty quests. It's either discipline or a cry for help. The ratings don't care which."},
  {id:"hundred",n:"Syndicated",                   how:"Complete 100 quests",                  box:"legendary", test:p=>(p.doneCount||0)>=100,
   line:"One hundred quests. You're a recurring character now. Try not to let the writers kill you off."},
  {id:"st3",    n:"Suspiciously Consistent",      how:"Keep a 3-day streak",                  box:"bronze",    test:p=>(p.streak||0)>=3,
   line:"Three days in a row. Experts call this a pattern. Your track record calls it a fluke."},
  {id:"st7",    n:"A Whole Week, Somehow",        how:"Keep a 7-day streak",                  box:"silver",    test:p=>(p.streak||0)>=7,
   line:"Seven straight days. Somewhere, a habit-tracking app just shed a single tear."},
  {id:"st14",   n:"Who Even Are You",             how:"Keep a 14-day streak",                 box:"gold",      test:p=>(p.streak||0)>=14,
   line:"Two weeks straight. We ran a background check. It really is you."},
  {id:"raid",   n:"Raid Cleared",                 how:"Complete a Raid boss quest",           box:"silver",    ev:"raid",
   line:"You finished a Raid boss quest. A production assistant just lost a bet."},
  {id:"late",   n:"Fashionably Late",             how:"Complete an overdue quest",            box:null,        ev:"late",
   line:"Congratulations on doing the thing you already promised to do, only later."},
  {id:"ko",     n:"Defeated by Paperwork",        how:"Get knocked out",                      box:"bronze",    ev:"ko",
   line:"Knocked out by your own to-do list. Here's a pity box, mostly so the audience can watch you open it sadly."},
  {id:"kill",   n:"Local Celebrity",              how:"Defeat your first boss",               box:null,        ev:"kill",
   line:"Your first boss kill. The neighborhood is safer. Marginally."},
  {id:"floor",  n:"Stairwell Secured",            how:"Climb the whole ladder and defeat a Floor boss", box:null, ev:"floorboss",
   line:"Six bosses in one week, ending with the Floor boss. The Platinum Box is yours. The boss gets a closed-casket episode."},
  {id:"sniper", n:"Knows Thyself",                how:"Land 5 on-target time estimates",      box:"silver",    test:p=>(p.onTargetCount||0)>=5,
   line:"Five accurate time estimates. You actually know how long things take. Terrifying."},
  {id:"planner",n:"Planning Is Not Doing",        how:"Add 10 quests in one day",             box:null,        test:p=>!!p.adds&&p.adds.d===today()&&p.adds.n>=10,
   line:"Ten new quests in one day. Making the list feels productive, doesn't it? It isn't."},
  {id:"quit",   n:"Strategic Retreat",            how:"Abandon a quest",                      box:null,        ev:"abandon",
   line:"The audience respects a crawler who knows when to quit. Kidding. They're booing."},
  {id:"lv5",    n:"Mid-Card Talent",              how:"Reach level 5",                        box:"silver",    test:p=>levelInfo(p.xp).L>=5,
   line:"Level 5. You're no longer the crawler we'd bet on dying first. Second, maybe."},
  {id:"lv10",   n:"Main Event",                   how:"Reach level 10",                       box:"gold",      test:p=>levelInfo(p.xp).L>=10,
   line:"Level 10. The sponsors know your name now. They pronounce it wrong, but they know it."},
  {id:"treat",  n:"Retail Therapy",               how:"Claim a real-world prize",             box:null,        ev:"reward",
   line:"You spent pretend gold on a real thing. Economists are baffled."},
  {id:"steps",  n:"Project Manager",              how:"Finish a quest with 5 or more steps",  box:"bronze",    ev:"steps5",
   line:"Five steps, all checked. Look at you, breaking big things into small things like a functional adult."},
  {id:"night",  n:"The Dungeon Never Sleeps",     how:"Complete a quest between midnight and 4 a.m.", box:"bronze", ev:"night",
   line:"It's the middle of the night. The dungeon never sleeps, and apparently neither do you. Go to bed."},
  {id:"hoard",  n:"Box Hoarder",                  how:"Hold 5 unopened loot boxes",           box:null,        test:p=>(p.boxes||[]).length>=5,
   line:"Five unopened boxes. They don't get better with age. Open them, coward."},
  {id:"petpick",n:"Emotional Support Monster",    how:"Choose a pet",                         box:null,        test:p=>Object.keys(p.pets||{}).length>=1,
   line:"You have a pet now. It is contractually obligated to like you."},
  {id:"bond5",  n:"Best Friends, Probably",       how:"Reach bond level 5 with a pet",        box:"silver",    test:p=>Object.values(p.pets||{}).some(x=>bondLevel(x.bond)>=5),
   line:"Bond level 5. Your pet has stopped plotting against you. Mostly."},
  {id:"hatch",  n:"Some Assembly Required",       how:"Hatch a Mystery Egg",                  box:null,        ev:"hatch",
   line:"An egg hatched. You are now responsible for another living thing. Good luck to it."},
  {id:"zoo",    n:"Zookeeper",                    how:"Own 4 pets",                           box:"gold",      test:p=>Object.keys(p.pets||{}).length>=4,
   line:"Four pets. The fire marshal has some questions."},
  {id:"onething", n:"Did Literally One Thing",     how:"Finish exactly one quest in a day",     box:null,        ev:"onething",
   line:"One quest. The whole day. One. The audience watched every second of it, which says more about them."},
  {id:"resched3", n:"Professional Rescheduler",    how:"Push back the same quest's due date 3 times", box:null,   ev:"resched3",
   line:"Three reschedules. At this point the quest is less a task and more a recurring character."},
  {id:"buzzer",   n:"Buzzer Beater",               how:"Finish a quest in the last 10 minutes of the day (2:50 to 3 a.m.)", box:"bronze", ev:"buzzer",
   line:"Finished with minutes to spare. Was it planned? No. Does it count? Unfortunately, yes."},
  {id:"tourist", n:"Dungeon Tourist",             how:"Experience 5 different floor themes",  box:"silver",    test:p=>(p.themesSeen||[]).filter(x=>x!=="lobby").length>=5,
   line:"Five themed floors. You've seen more of this dungeon than most of the people who built it."},
  {id:"chosen",  n:"Character Creation, Finally", how:"Choose your race and class on Floor 3",  box:"gold",      ev:"chosen",
   line:"Three floors in and you've finally decided what you are. Most people sort that out before the dungeon."},
  {id:"regular", n:"Regular at the Bar",          how:"Visit the safe room on 7 different days", box:"bronze",   test:p=>(p.safeVisits||0)>=7,
   line:"Seven visits. The cook has started saving you the good stool. It has three legs, which is one more than the others."},
  {id:"bounty5", n:"Bounty Hunter (Part-Time)",   how:"Complete 5 safe-room bounties",         box:"silver",    test:p=>(p.bounties||0)>=5,
   line:"Five bounties. You'd be a legend if any of them had involved actual danger."},
  {id:"sellout", n:"Sold Out",                    how:"Accept 3 sponsor deals",                box:"silver",    test:p=>(p.sponsorsTaken||0)>=3,
   line:"Three sponsors. Your integrity was sold for parts. The parts were worth more."},
  {id:"contract",n:"Brand Ambassador",            how:"Complete a sponsor contract",           box:"bronze",    ev:"contract",
   line:"You did exactly what a sponsor asked. They're as surprised as we are."},
  {id:"topten",  n:"Top Ten Material",            how:"Crack the crawler top 10",              box:"bronze",    ev:"topten",
   line:"Top ten. Your rivals are pretending they didn't see it. They saw it."},
  {id:"number1", n:"Number One With a Bullet",    how:"Reach #1 in the crawler rankings",      box:"gold",      ev:"number1",
   line:"Number one. Enjoy it. Everyone below you has started a group chat about you."},
  {id:"binge",  n:"Binge Watcher",                how:"Watch 5 recap episodes",               box:"bronze",    test:p=>(p.watched||0)>=5,
   line:"Five recap episodes. You'd rather watch yourself do things than do things. Relatable."},
  {id:"legend", n:"Chat Went Feral",              how:"Pull a Legendary item from a box",     box:null,        ev:"legendary",
   line:"A Legendary drop. The chat moderators are not paid enough for this."},
  {id:"magic1",n:"Actually Magic",how:"Pull a Unique item from a box",box:"gold",ev:"magical",line:"A Unique item. The producers checked the odds twice and fired the guy who set them."},
  {id:"review4",n:"Sunday Ritual",how:"Do the weekly review 4 times",gold:120,test:p=>((p.cnt||{}).reviews||0)>=4,line:"Four weeks of looking at the board on purpose. The crowd finds this deeply unsettling."},
  {id:"makerset",n:"Maker's Set",how:"Wear 3 workbench-only pieces at once",gold:150,test:p=>makerPieces(p)>=3,line:"Head to toe in things you made. The sponsors want to know your tailor."},
  {id:"weekly3",n:"Limited Run",how:"Make 3 different weekly patterns",box:"gold",test:p=>ITEMS.filter(i=>i.weekly&&(p.owned||[]).includes(i.id)).length>=3,line:"Gone next week, on your belt forever."},
  {id:"pattern1",n:"Made, Not Found",how:"Make a workbench-only pattern",gold:80,test:p=>((p.cnt||{}).patterns||0)>=1,line:"Nobody dropped this. You built it. The System is mildly threatened."},
  {id:"pattern6",n:"Six Patterns Deep",how:"Own 6 workbench-only items",box:"gold",test:p=>ITEMS.filter(i=>i.craft&&(p.owned||[]).includes(i.id)).length>=6,line:"Your workbench has a waiting list."},
  {id:"patternall",n:"Master of the Bench",how:"Own every workbench-only item",box:"legendary",test:p=>ITEMS.filter(i=>i.craft&&!i.weekly).every(i=>(p.owned||[]).includes(i.id)),line:"Every pattern, every piece, all by hand. Sponsors are asking for your rates."},
  {id:"magic5",n:"Archmage (Self-Appointed)",how:"Own every Unique item",box:"legendary",test:p=>ITEMS.filter(i=>i.rar==="magical").every(i=>(p.owned||[]).includes(i.id)),line:"Every Unique item. You glow in the dark now. Literally."},
  {id:"trinket1",n:"Accessorized",how:"Put a trinket on your pet",gold:20,test:p=>!!(activePet(p)&&wearing(p).trinket),line:"Your pet is wearing jewelry. It's dressed better than you. It always was."},
  {id:"fogwar",n:"Fog of War",how:"Reach the stairwell without a single map",gold:80,sec:1,test:p=>C(p,"fogwar")>=1,line:"You crossed a whole floor blind. The audience assumed you had a plan. You did not have a plan."},
  {id:"maps10",n:"Map Hoarder",how:"Collect 10 boss maps",gold:50,test:p=>C(p,"maps")>=10,line:"Ten maps. Your backpack is mostly paper now. It crinkles when you fight."},
  {id:"map1",n:"Cartographer",how:"Map a whole floor",box:"gold",test:p=>C(p,"explored")>=1,line:"Every room on the floor, mapped. You drew it yourself. It's mostly accurate."},
  {id:"map5",n:"Master Cartographer",how:"Map 5 whole floors",box:"legendary",test:p=>C(p,"explored")>=5,line:"Five floors mapped. Other crawlers have started buying your maps. You have no license."},
  {id:"secret1",n:"Behind the Bookcase",how:"Find a secret room on the map",gold:40,test:p=>C(p,"secrets")>=1,line:"A hidden room! It was behind a wall. Most things are, if you're nosy enough."},
  {id:"merch1",n:"Impulse Buy",how:"Buy something from a wandering merchant",gold:20,test:p=>C(p,"merchant")>=1,line:"You bought gear from a man who lives inside a wall. No refunds. No receipts. No walls."},
  {id:"celest1",n:"Written in the Stars",how:"Open a Celestial Box",gold:100,ev:"celestial",line:"A box from space. You opened it in your kitchen. The universe is mildly offended."},
  {id:"show1",n:"Late Night Debut",how:"Appear on a talk show",box:"silver",ev:"onshow",line:"You were on TV. Your mother has recorded it. Your mother has questions."},
  {id:"pledge1",n:"Man of Your Word",how:"Keep a promise made on a talk show",gold:60,ev:"pledgekept",line:"You kept a promise on live TV. The host had a whole bit prepared for when you didn't."},
  {id:"pledge3",n:"Promise Keeper",how:"Keep 3 talk show promises",box:"gold",test:p=>((p.show||{}).kept||0)>=3,line:"Three promises kept. The talk shows have stopped betting against you. Mostly."},
  {id:"liar",n:"Liar, Liar",how:"Break a talk show promise",gold:5,ev:"pledgebroken",sec:1,line:"You broke a promise on live TV. The clip has a remix now."},
  {id:"viral",n:"Went Viral",how:"Give a chaotic answer that lands",gold:50,ev:"viral",sec:1,line:"Your chaotic answer is now a sound people use for their pets' videos."},
  {id:"ring1",n:"Ring Bearer",how:"Own a ring",gold:20,test:p=>ITEMS.some(i=>i.slot==="ring"&&(p.owned||[]).includes(i.id)),line:"A ring. It doesn't whisper to you. Probably."},
  {id:"ring5",n:"Jewelry Hoarder",how:"Own 5 rings",gold:60,test:p=>ITEMS.filter(i=>i.slot==="ring"&&(p.owned||[]).includes(i.id)).length>=5,line:"Five rings. You only have so many fingers and you're using one."},
  {id:"d2",n:"Two in a Row (Technically)",how:"Complete 2 quests",gold:10,test:p=>(p.doneCount||0)>=2,line:"Two quests. A pattern is emerging. A weak one."},
  {id:"d3",n:"Hat Trick",how:"Complete 3 quests",gold:10,test:p=>(p.doneCount||0)>=3,line:"Three quests. Somebody throw a hat. Not at you."},
  {id:"d5",n:"High Five",how:"Complete 5 quests",gold:15,test:p=>(p.doneCount||0)>=5,line:"Five quests. Nobody is going to high-five you. Do it yourself."},
  {id:"d25",n:"Quarter Century of Chores",how:"Complete 25 quests",gold:40,test:p=>(p.doneCount||0)>=25,line:"Twenty-five quests. That's a lot of things you'd rather not have done."},
  {id:"d75",n:"Seventy-Five and Still Alive",how:"Complete 75 quests",gold:60,test:p=>(p.doneCount||0)>=75,line:"Seventy-five quests and no permanent injuries. Mostly."},
  {id:"d150",n:"Prime Time Slot",how:"Complete 150 quests",box:"silver",test:p=>(p.doneCount||0)>=150,line:"A hundred and fifty quests. The network moved you to a better time slot. It's 3 a.m."},
  {id:"d200",n:"Two Hundred Bodies",how:"Complete 200 quests",gold:120,test:p=>(p.doneCount||0)>=200,line:"Two hundred quests buried. The to-do list is filing a missing persons report."},
  {id:"d250",n:"Syndication Deal",how:"Complete 250 quests",box:"gold",test:p=>(p.doneCount||0)>=250,line:"Two hundred fifty. Reruns of your productivity now air in four countries."},
  {id:"d365",n:"A Year of Days",how:"Complete 365 quests",gold:200,test:p=>(p.doneCount||0)>=365,line:"Three hundred sixty-five quests. One for every day, if you'd been consistent. You weren't."},
  {id:"d500",n:"Five Hundred Club",how:"Complete 500 quests",box:"gold",test:p=>(p.doneCount||0)>=500,line:"Five hundred. The club has no perks. The club is a folding chair."},
  {id:"d750",n:"Ratings Juggernaut",how:"Complete 750 quests",gold:400,test:p=>(p.doneCount||0)>=750,line:"Seven hundred fifty quests. Executives are scared of you."},
  {id:"d1000",n:"One Thousand Cuts",how:"Complete 1000 quests",box:"legendary",test:p=>(p.doneCount||0)>=1000,line:"A thousand quests. The dungeon is bleeding out slowly."},
  {id:"e1a",n:"Trash Collector",how:"Complete 10 Trash mob quests",gold:20,test:p=>C(p,"e1")>=10,line:"Ten trash mobs. Someone has to take out the trash. Apparently it's you."},
  {id:"e1b",n:"Pest Control",how:"Complete 50 Trash mob quests",gold:60,test:p=>C(p,"e1")>=50,line:"Fifty trash mobs. The small stuff fears you now."},
  {id:"e2a",n:"Grunt Work",how:"Complete 10 Grunt quests",gold:20,test:p=>C(p,"e2")>=10,line:"Ten grunts. Unglamorous, necessary, invisible. Like you."},
  {id:"e2b",n:"Middle Management",how:"Complete 50 Grunt quests",gold:60,test:p=>C(p,"e2")>=50,line:"Fifty grunts. You've been promoted to managing grunts. Congratulations?"},
  {id:"e3a",n:"Elite Squad",how:"Complete 10 Elite quests",gold:20,test:p=>C(p,"e3")>=10,line:"Ten elites. You're starting to look competent. Stop it, it's unsettling."},
  {id:"e3b",n:"Elite Fifty",how:"Complete 50 Elite quests",gold:60,test:p=>C(p,"e3")>=50,line:"Fifty elites. You are the elite now. The bar has been lowered to meet you."},
  {id:"e4a",n:"Mini-Boss Rush",how:"Complete 5 Mini-boss quests",gold:20,test:p=>C(p,"e4")>=5,line:"Five mini-bosses. Small bosses, big ego."},
  {id:"e4b",n:"Mid-Season Finale",how:"Complete 25 Mini-boss quests",gold:60,test:p=>C(p,"e4")>=25,line:"Twenty-five mini-bosses. Cliffhanger: will you ever rest?"},
  {id:"habit3",n:"It's Hatching",how:"Keep a habit going 3 times in a row",gold:15,test:p=>(p.habitBest||0)>=3,line:"Three in a row. Something in the egg is moving."},
  {id:"habit7",n:"Habit Forming",how:"Keep a habit going 7 times in a row",gold:30,test:p=>(p.habitBest||0)>=7,line:"A full week. The audience didn't think you had it in you. Neither did you."},
  {id:"habit30",n:"Fully Bonded",how:"Keep a habit going 30 times in a row",gold:80,test:p=>(p.habitBest||0)>=30,line:"Thirty in a row. It's not a quest anymore. It's just a thing you do."},
  {id:"habit66",n:"Tamed",how:"Keep a habit going 66 times in a row",gold:150,test:p=>(p.habitBest||0)>=66,line:"Sixty-six. Science says it's yours now. The creature agrees."},
  {id:"e5a",n:"Raid Leader",how:"Complete 3 Raid boss quests",gold:20,test:p=>C(p,"e5")>=3,line:"Three raid bosses. You'd lead a raid if anyone would join you."},
  {id:"e5b",n:"Server First",how:"Complete 10 Raid boss quests",gold:60,test:p=>C(p,"e5")>=10,line:"Ten raid bosses. The leaderboard has your name. Spelled wrong."},
  {id:"str10",n:"Heavy Lifting",how:"Complete 10 Strength quests",gold:25,test:p=>C(p,"sSTR")>=10,line:"Ten Strength quests. Lift with your legs. Or don't. We're not your mom."},
  {id:"str50",n:"Absolute Unit",how:"Complete 50 Strength quests",gold:75,test:p=>C(p,"sSTR")>=50,line:"Fifty Strength quests. Doors fear you."},
  {id:"strl5",n:"Gym Rat-Adjacent",how:"Reach Strength 5",gold:40,test:p=>lvlOf(p,"STR")>=5,line:"Strength 5. You've walked past a gym."},
  {id:"strl10",n:"Built Different",how:"Reach Strength 10",box:"silver",test:p=>lvlOf(p,"STR")>=10,line:"Strength 10. Built different. Specifically, built out of chores."},
  {id:"int10",n:"Galaxy Brain",how:"Complete 10 Intelligence quests",gold:25,test:p=>C(p,"sINT")>=10,line:"Ten Intelligence quests. Your brain is now slightly larger. Medically, this is concerning."},
  {id:"int50",n:"Big Brain Energy",how:"Complete 50 Intelligence quests",gold:75,test:p=>C(p,"sINT")>=50,line:"Fifty Intelligence quests. You read the terms and conditions once."},
  {id:"intl5",n:"Overthinker",how:"Reach Intelligence 5",gold:40,test:p=>lvlOf(p,"INT")>=5,line:"Intelligence 5. You've thought about this achievement for too long already."},
  {id:"intl10",n:"Self-Certified Genius",how:"Reach Intelligence 10",box:"silver",test:p=>lvlOf(p,"INT")>=10,line:"Intelligence 10. The certificate is printed on regular paper."},
  {id:"con10",n:"Hydration Station",how:"Complete 10 Constitution quests",gold:25,test:p=>C(p,"sCON")>=10,line:"Ten Constitution quests. Your kidneys sent a thank-you note."},
  {id:"con50",n:"Iron Lungs",how:"Complete 50 Constitution quests",gold:75,test:p=>C(p,"sCON")>=50,line:"Fifty Constitution quests. You can now climb stairs without a soundtrack of wheezing."},
  {id:"conl5",n:"Hard to Kill",how:"Reach Constitution 5",gold:40,test:p=>lvlOf(p,"CON")>=5,line:"Constitution 5. The dungeon tried. The dungeon will try again."},
  {id:"conl10",n:"Unkillable (Probably)",how:"Reach Constitution 10",box:"silver",test:p=>lvlOf(p,"CON")>=10,line:"Constitution 10. Probably. Don't test it."},
  {id:"dex10",n:"Nimble Fingers",how:"Complete 10 Dexterity quests",gold:25,test:p=>C(p,"sDEX")>=10,line:"Ten Dexterity quests. Your hands do things now. On purpose."},
  {id:"dex50",n:"Speedrun Hands",how:"Complete 50 Dexterity quests",gold:75,test:p=>C(p,"sDEX")>=50,line:"Fifty Dexterity quests. Your fingers move faster than your excuses."},
  {id:"dexl5",n:"Quick Hands",how:"Reach Dexterity 5",gold:40,test:p=>lvlOf(p,"DEX")>=5,line:"Dexterity 5. Pickpockets respect you."},
  {id:"dexl10",n:"Hands of Lightning",how:"Reach Dexterity 10",box:"silver",test:p=>lvlOf(p,"DEX")>=10,line:"Dexterity 10. Please stop touching things that fast."},
  {id:"cha10",n:"People Person",how:"Complete 10 Charisma quests",gold:25,test:p=>C(p,"sCHA")>=10,line:"Ten Charisma quests. You talked to humans. Voluntarily."},
  {id:"cha50",n:"Main Character",how:"Complete 50 Charisma quests",gold:75,test:p=>C(p,"sCHA")>=50,line:"Fifty Charisma quests. Side characters have started orbiting you."},
  {id:"chal5",n:"Smooth Talker",how:"Reach Charisma 5",gold:40,test:p=>lvlOf(p,"CHA")>=5,line:"Charisma 5. You could sell sand in a desert. Specifically, this dungeon."},
  {id:"chal10",n:"Cult of Personality",how:"Reach Charisma 10",box:"silver",test:p=>lvlOf(p,"CHA")>=10,line:"Charisma 10. Three people would follow you into a fire. Two of them are pets."},
  {id:"renaissance",n:"Renaissance Crawler",how:"Reach level 3 in every stat",box:"silver",test:p=>Object.keys(STATS).every(k=>lvlOf(p,k)>=3),line:"Level 3 in everything. Jack of all trades, master of the to-do list."},
  {id:"lopsided",n:"Lopsided",how:"Reach level 5 in one stat while another is still level 1",gold:20,test:p=>{const l=Object.keys(STATS).map(k=>lvlOf(p,k));return Math.max(...l)>=5&&Math.min(...l)<=1;},sec:1,line:"One stat is huge. One is a rumor. You look like a crab."},
  {id:"lv2",n:"Level Two: Electric Boogaloo",how:"Reach level 2",gold:10,test:p=>levelInfo(p.xp||0).L>=2,line:"Level 2. The sequel nobody asked for."},
  {id:"lv3",n:"Third Time's the Charm",how:"Reach level 3",gold:10,test:p=>levelInfo(p.xp||0).L>=3,line:"Level 3. Charming. Barely."},
  {id:"lv15",n:"Mid-Tier Menace",how:"Reach level 15",gold:100,test:p=>levelInfo(p.xp||0).L>=15,line:"Level 15. Menacing to mid-tier threats only."},
  {id:"lv20",n:"Twenty and Plenty",how:"Reach level 20",box:"gold",test:p=>levelInfo(p.xp||0).L>=20,line:"Level 20. Plenty of what, nobody can say."},
  {id:"lv25",n:"Quarter-Life Crisis",how:"Reach level 25",gold:200,test:p=>levelInfo(p.xp||0).L>=25,line:"Level 25. Time to buy a sports car you can't afford with gold you don't have."},
  {id:"lv30",n:"Dirty Thirty",how:"Reach level 30",box:"legendary",test:p=>levelInfo(p.xp||0).L>=30,line:"Level 30. The dungeon is starting to take you seriously. Gross."},
  {id:"st30",n:"Habit Formed (Allegedly)",how:"Reach a 30-day streak",box:"silver",test:p=>(p.streak||0)>=30,line:"Thirty days. Scientists say that's a habit. Scientists have never met you."},
  {id:"st60",n:"Two Months of Not Quitting",how:"Reach a 60-day streak",box:"gold",test:p=>(p.streak||0)>=60,line:"Sixty days. Your past self would not believe this. Your past self is unreliable."},
  {id:"st100",n:"Triple Digits",how:"Reach a 100-day streak",box:"celestial",test:p=>(p.streak||0)>=100,line:"A hundred-day streak. The streak has its own fan club now."},
  {id:"st365",n:"Calendar Destroyer",how:"Reach a 365-day streak",box:"celestial",test:p=>(p.streak||0)>=365,line:"A full year. The calendar has surrendered."},
  {id:"day5",n:"Busy Bee",how:"Finish 5 quests in a single day",gold:20,test:p=>C(p,"bestDay")>=5,line:"Five quests in one day. Bzzz. Productive bzzz."},
  {id:"day10",n:"Productivity Montage",how:"Finish 10 quests in a single day",box:"bronze",test:p=>C(p,"bestDay")>=10,line:"Ten in a day. Somebody cue the inspirational music."},
  {id:"day20",n:"Who Hurt You?",how:"Finish 20 quests in a single day",box:"silver",test:p=>C(p,"bestDay")>=20,line:"Twenty quests in a day. This isn't productivity. This is a cry for help with a checklist."},
  {id:"early5",n:"Early Bird Gets the XP",how:"Finish 5 quests before 7 a.m.",gold:30,test:p=>C(p,"early")>=5,line:"Five quests before 7 a.m. The worm never stood a chance."},
  {id:"dawn",n:"Dawn Patrol",how:"Finish a quest before 6 a.m.",gold:15,test:p=>C(p,"dawn")>=1,sec:1,line:"Before 6 a.m. Either very disciplined or never went to bed. We don't judge. We do, actually."},
  {id:"night5",n:"Night Shift",how:"Finish 5 quests after 10 p.m.",gold:30,test:p=>C(p,"lateNight")>=5,line:"Five after 10 p.m. Your circadian rhythm filed a complaint."},
  {id:"weekend1",n:"Saturday Grind",how:"Finish a quest on a weekend",gold:10,test:p=>C(p,"weekend")>=1,line:"A weekend quest. Weekends are a social construct anyway."},
  {id:"weekend25",n:"No Days Off",how:"Finish 25 quests on weekends",gold:80,test:p=>C(p,"weekend")>=25,line:"Twenty-five weekend quests. Rest is for people with smaller to-do lists."},
  {id:"ontime10",n:"Punctual",how:"Finish 10 quests with due dates on time",gold:30,test:p=>C(p,"onTime")>=10,line:"Ten on-time quests. Deadlines are confused and slightly afraid."},
  {id:"ontime50",n:"Deadline Whisperer",how:"Finish 50 quests with due dates on time",box:"silver",test:p=>C(p,"onTime")>=50,line:"Fifty on time. Duke Deadline has requested a restraining order."},
  {id:"late5",n:"Chronically Late",how:"Clear 5 overdue quests",gold:20,test:p=>C(p,"lateDone")>=5,line:"Five overdue quests cleared. Better late than never. Barely better."},
  {id:"late25",n:"Fashionably Very Late",how:"Clear 25 overdue quests",gold:40,test:p=>C(p,"lateDone")>=25,line:"Twenty-five late clears. Your watch is decorative."},
  {id:"acc5",n:"Called It",how:"Land 10 quests within your estimate",gold:25,test:p=>(p.onTargetCount||0)>=10,line:"Ten estimates on target. You know yourself. Terrifying."},
  {id:"acc25",n:"Human Stopwatch",how:"Land 25 quests within your estimate",gold:75,test:p=>(p.onTargetCount||0)>=25,line:"Twenty-five accurate estimates. Clocks consult you now."},
  {id:"acc100",n:"Time Lord (Unlicensed)",how:"Land 100 quests within your estimate",box:"gold",test:p=>(p.onTargetCount||0)>=100,line:"A hundred accurate estimates. Time bends a little when you walk by."},
  {id:"steps10",n:"Step by Step",how:"Finish 10 quests that had steps",gold:30,test:p=>C(p,"withSteps")>=10,line:"Ten multi-step quests. You broke big things into small things. Very adult."},
  {id:"rep10",n:"Creature of Habit",how:"Finish 10 routines or habits",gold:30,test:p=>C(p,"repeatDone")>=10,line:"Ten repeats. You're becoming a routine. Routines are boring. Boring wins."},
  {id:"rep100",n:"Groundhog Day",how:"Finish 100 routines or habits",box:"silver",test:p=>C(p,"repeatDone")>=100,line:"A hundred repeats. Same quest, same you, same applause."},
  {id:"marathon",n:"Marathon Session",how:"Finish a quest estimated at 3 hours or more",gold:40,test:p=>C(p,"longQuest")>=1,line:"Three hours or more. Your chair has your shape now."},
  {id:"micro10",n:"Micro-Productive",how:"Finish 10 quests estimated at 5 minutes or less",gold:20,test:p=>C(p,"tinyQuest")>=10,line:"Ten tiny quests. Death by a thousand small wins."},
  {id:"speedrun",n:"Speedrun Any%",how:"Finish a quest within a minute of adding it",gold:15,test:p=>C(p,"speedrun")>=1,sec:1,line:"Added it, did it, done in under a minute. Why was this even on the list?"},
  {id:"ancient",n:"Archaeologist",how:"Finish a quest that sat on your list for over 30 days",gold:40,test:p=>C(p,"ancient")>=1,sec:1,line:"Thirty-plus days old. We had to carbon-date it."},
  {id:"taxes",n:"Death and Taxes",how:"Finish a quest about taxes",gold:30,test:p=>C(p,"tax")>=1,sec:1,line:"Taxes, done. Only death remains, and the dungeon is working on it."},
  {id:"dishes10",n:"Dish Destroyer",how:"Finish 10 quests about dishes",gold:25,test:p=>C(p,"dish")>=10,line:"Ten dish quests. The sink fears you. The sink will refill. The sink always refills."},
  {id:"laundry10",n:"Laundry Day, Every Day",how:"Finish 10 laundry quests",gold:25,test:p=>C(p,"laundry")>=10,line:"Ten laundry quests. Somewhere, a single missing sock weeps."},
  {id:"inbox25",n:"Inbox Zero Hero",how:"Finish 25 quests about email",gold:50,test:p=>C(p,"email")>=25,line:"Twenty-five email quests. Reply-all is still a war crime."},
  {id:"calls5",n:"Phone Anxiety Survivor",how:"Finish 5 quests about calls",gold:25,test:p=>C(p,"call")>=5,line:"Five calls. You talked on the phone like it's 1997. Brave."},
  {id:"gym10",n:"Gym Membership Justified",how:"Finish 10 gym or workout quests",gold:40,test:p=>C(p,"gym")>=10,line:"Ten gym quests. The membership is now technically worth it."},
  {id:"added10",n:"List Maker",how:"Add 10 quests",gold:10,test:p=>C(p,"added")>=10,line:"Ten quests added. Writing things down: step one of never doing them."},
  {id:"added100",n:"Professional List Maker",how:"Add 100 quests",gold:60,test:p=>C(p,"added")>=100,line:"A hundred quests added. Your list has a list."},
  {id:"overcommit",n:"Overcommitted",how:"Add 20 quests in a single day",gold:15,test:p=>p.adds&&p.adds.n>=20,sec:1,line:"Twenty new quests in one day. Bold. Optimistic. Doomed."},
  {id:"quit10",n:"Strategic Retreat Specialist",how:"Abandon 10 quests",gold:10,test:p=>C(p,"abandoned")>=10,sec:1,line:"Ten quests abandoned. That's not quitting, that's 'reprioritizing.'"},
  {id:"bk10",n:"Boss Hunter",how:"Defeat 10 bosses",gold:50,test:p=>C(p,"bossKills")>=10,line:"Ten bosses down. They've started a support group."},
  {id:"bk25",n:"Boss Collector",how:"Defeat 25 bosses",box:"silver",test:p=>C(p,"bossKills")>=25,line:"Twenty-five bosses. You should frame them."},
  {id:"bk50",n:"Final Boss Energy",how:"Defeat 50 bosses",box:"gold",test:p=>C(p,"bossKills")>=50,line:"Fifty bosses. You're somebody's final boss now."},
  {id:"bk100",n:"Exterminator",how:"Defeat 100 bosses",box:"legendary",test:p=>C(p,"bossKills")>=100,line:"A hundred bosses. The dungeon is running out of management."},
  {id:"clear3",n:"Three-Peat",how:"Clear 3 floors",box:"gold",test:p=>C(p,"cleared")>=3,line:"Three floors cleared. The stairwell knows you by name."},
  {id:"clear10",n:"Stairmaster",how:"Clear 10 floors",box:"legendary",test:p=>C(p,"cleared")>=10,line:"Ten floors cleared. Your calves are legendary."},
  {id:"fl2",n:"Downstairs",how:"Reach floor 2",gold:20,test:p=>(p.bossCount||0)>=2,line:"Floor 2. It's like floor 1 but with more regret."},
  {id:"fl5",n:"Deep Diver",how:"Reach floor 5",gold:60,test:p=>(p.bossCount||0)>=5,line:"Floor 5. The air is worse down here."},
  {id:"fl10",n:"Floor Ten, Somehow",how:"Reach floor 10",box:"gold",test:p=>(p.bossCount||0)>=10,line:"Floor 10. Nobody expected this. Least of all you."},
  {id:"fl20",n:"Too Deep",how:"Reach floor 20",box:"legendary",test:p=>(p.bossCount||0)>=20,line:"Floor 20. Please send snacks."},
  {id:"escape1",n:"Left Behind",how:"Leave a boss behind when the stairwell closes",gold:10,test:p=>C(p,"escapes")>=1,line:"The stairwell closed with bosses still standing. Everyone saw."},
  {id:"escape5",n:"Professional Straggler",how:"Leave bosses behind on 5 floors",gold:25,test:p=>C(p,"escapes")>=5,line:"Five times caught on the stairs. At this point, you live there."},
  {id:"open10",n:"Unboxing Influencer",how:"Open 10 loot boxes",gold:20,test:p=>(p.opened||0)>=10,line:"Ten boxes opened. Like and subscribe."},
  {id:"open50",n:"Box Addict",how:"Open 50 loot boxes",gold:60,test:p=>(p.opened||0)>=50,line:"Fifty boxes. The rattle sound lives in your head now."},
  {id:"open200",n:"Gambling Problem (Simulated)",how:"Open 200 loot boxes",box:"gold",test:p=>(p.opened||0)>=200,line:"Two hundred boxes. This is a cartoon. Please be normal about real ones."},
  {id:"own5",n:"Starting a Collection",how:"Own 5 different items",gold:30,test:p=>(p.owned||[]).length>=5,line:"Five items. A collection is just hoarding with shelves."},
  {id:"ownall",n:"Complete Set",how:"Own every item in the game",box:"legendary",test:p=>(p.owned||[]).length>=ITEMS.length,line:"Every item. The shop is out of reasons to exist."},
  {id:"gold500",n:"Moneybags",how:"Hold 500 gold at once",test:p=>(p.gold||0)>=500,line:"Five hundred gold in your pocket. Your pocket is very heavy."},
  {id:"gold2000",n:"Small Dragon's Hoard",how:"Hold 2,000 gold at once",test:p=>(p.gold||0)>=2000,line:"Two thousand gold. You're a dragon now. A small one. Spend it."},
  {id:"shop1",n:"Window Shopping Is Over",how:"Buy something in the shop",gold:10,test:p=>C(p,"bought")>=1,line:"First purchase. Money can't buy happiness, but it bought this."},
  {id:"shop10",n:"Shopaholic",how:"Buy 10 things in the shop",gold:30,test:p=>C(p,"bought")>=10,line:"Ten purchases. The shopkeeper bought a boat."},
  {id:"ptw",n:"Pay to Win",how:"Buy 5 loot boxes",gold:20,test:p=>C(p,"boxBought")>=5,line:"Five bought boxes. The sponsors would like a word. A happy word."},
  {id:"focus1",n:"Laser Focus",how:"Drink a Potion of Focus",gold:10,test:p=>C(p,"focusDrunk")>=1,line:"Focus potion down. Eyes wide. Jaw tight. Go."},
  {id:"focus10",n:"Caffeine Is a Personality",how:"Drink 10 Potions of Focus",gold:30,test:p=>C(p,"focusDrunk")>=10,line:"Ten focus potions. You vibrate at a frequency only dogs can hear."},
  {id:"scroll1",n:"Extension Granted",how:"Use a Scroll of Extension",gold:10,test:p=>C(p,"scrolls")>=1,line:"Deadline pushed back. Procrastination, but make it magic."},
  {id:"scroll10",n:"Professional Procrastinator",how:"Use 10 Scrolls of Extension",gold:20,test:p=>C(p,"scrolls")>=10,line:"Ten extensions. You've turned 'later' into an art form."},
  {id:"smoke1",n:"Ninja Vanish",how:"Throw a Smoke Bomb",gold:10,test:p=>C(p,"smokes")>=1,line:"Poof. The chore didn't see you leave. It'll be back."},
  {id:"smoke5",n:"Escape Artist",how:"Throw 5 Smoke Bombs",gold:20,test:p=>C(p,"smokes")>=5,line:"Five smoke bombs. Your chores have filed a missing person report."},
  {id:"poke1",n:"Poke",how:"Poke a mob instead of fighting it",gold:5,test:p=>C(p,"pokes")>=1,line:"You poked it. It did not like that. Nobody likes that."},
  {id:"poke50",n:"Professional Annoyer",how:"Poke mobs 50 times",gold:30,test:p=>C(p,"pokes")>=50,line:"Fifty pokes. The mobs have filed a formal complaint."},
  {id:"pokeooze",n:"Don't Touch It",how:"Poke an ooze 10 times",gold:25,sec:1,test:p=>C(p,"poke_ooze")>=10,line:"Ten pokes. Your finger is now 40% ooze. It's fine. Probably."},
  {id:"potion1",n:"Chug",how:"Drink a healing potion",gold:10,test:p=>C(p,"potions")>=1,line:"Glug glug. Tastes like cherry cough syrup and regret."},
  {id:"potion10",n:"Potion Seller's Favorite",how:"Drink 10 healing potions",gold:25,test:p=>C(p,"potions")>=10,line:"Ten potions. The potion seller named a kid after you."},
  {id:"bond10",n:"Best Friends Forever",how:"Reach bond level 10 with a pet",box:"gold",test:p=>Object.values(p.pets||{}).some(x=>bondLevel(x.bond)>=10),line:"Bond 10. Your pet would take a bullet for you. Or at least a mild inconvenience."},
  {id:"pets6",n:"Full Menagerie",how:"Collect every pet",box:"legendary",test:p=>Object.keys(p.pets||{}).length>=Object.keys(PETS).length,line:"Every pet. Your house smells like a zoo and you love it."},
  {id:"eggs3",n:"Egg Enthusiast",how:"Hatch 3 eggs",gold:40,test:p=>C(p,"hatched")>=3,line:"Three eggs hatched. You're basically a chicken now."},
  {id:"neglect",n:"Neglectful Owner",how:"Let your pet sulk",test:p=>petSulking(p),sec:1,line:"Your pet is sulking. It's telling everyone. Everyone believes it."},
  {id:"rest10",n:"Power Napper",how:"Rest in the safe room 10 times",gold:30,test:p=>C(p,"rests")>=10,line:"Ten naps in a booth. The cook bought you a pillow. With your face on it."},
  {id:"shelter1",n:"Bunker Mentality",how:"Shelter in the safe room",gold:10,test:p=>C(p,"shelters")>=1,line:"Hiding from the cameras. Ratings plummet. Your blood pressure thanks you."},
  {id:"shelter5",n:"Professional Hider",how:"Shelter 5 times",gold:20,test:p=>C(p,"shelters")>=5,line:"Five shelter days. The producers are suing. Lovingly."},
  {id:"regular30",n:"Regular's Regular",how:"Visit the safe room on 30 different days",box:"silver",test:p=>(p.safeVisits||0)>=30,line:"Thirty visits. The cook named a soup after you. It's mostly water."},
  {id:"bounty25",n:"Bounty Baron",how:"Complete 25 bounties",box:"gold",test:p=>(p.bounties||0)>=25,line:"Twenty-five bounties. Wanted posters now say 'wanted: by you.'"},
  {id:"decline3",n:"Integrity Intact (Mostly)",how:"Turn down 3 sponsor deals",gold:30,test:p=>C(p,"declined")>=3,line:"Three sponsors rejected. Your integrity is intact. Your wallet is not."},
  {id:"shill5",n:"Corporate Shill",how:"Complete 5 sponsor contracts",box:"silver",test:p=>(p.contractsDone||0)>=5,line:"Five contracts. You now say the brand name in your sleep."},
  {id:"view1000",n:"Somebody's Watching",how:"Reach 1,000 viewers",gold:10,test:p=>(p.viewers||0)>=1000,line:"A thousand viewers. Somebody's watching. Several somebodies. Wave."},
  {id:"view25000",n:"Trending",how:"Reach 25,000 viewers",gold:40,test:p=>(p.viewers||0)>=25000,line:"Twenty-five thousand viewers. You're trending between a cat video and a recall notice."},
  {id:"view100000",n:"Viral",how:"Reach 100,000 viewers",box:"silver",test:p=>(p.viewers||0)>=100000,line:"A hundred thousand viewers. You're a meme now. Not a nice one."},
  {id:"view1000000",n:"Household Name",how:"Reach 1,000,000 viewers",box:"gold",test:p=>(p.viewers||0)>=1000000,line:"A million viewers. Strangers know your name and your laundry schedule."},
  {id:"view10000000",n:"Global Phenomenon",how:"Reach 10,000,000 viewers",box:"legendary",test:p=>(p.viewers||0)>=10000000,line:"Ten million. There are documentaries. They're unflattering."},
  {id:"top5",n:"Podium Contender",how:"Reach the top 5 in the crawler rankings",gold:50,test:p=>p.rank&&p.rank.best<=5&&p.rank.best>0&&(p.boss&&p.boss.total>0),line:"Top five. Close enough to smell the podium. It smells like sweat."},
  {id:"watch1",n:"Self-Obsessed",how:"Watch a recap episode",gold:10,test:p=>(p.watched||0)>=1,line:"You watched a show about yourself. Healthy. Totally healthy."},
  {id:"watch25",n:"Season Pass",how:"Watch 25 recap episodes",gold:60,test:p=>(p.watched||0)>=25,line:"Twenty-five episodes. You're your own biggest fan. Possibly only fan."},
  {id:"themes10",n:"Seen It All",how:"Experience all 10 floor themes",box:"gold",test:p=>(p.themesSeen||[]).filter(x=>x!=="lobby").length>=10,line:"Every theme. The set designers have run out of ideas."},
  {id:"look1",n:"Glow Up",how:"Customize your look",gold:10,test:p=>C(p,"looks")>=1,line:"New look. Same crawler. The camera loves you. The camera is contractually obligated."},
  {id:"look5",n:"Identity Crisis",how:"Change your look 5 times",gold:15,test:p=>C(p,"looks")>=5,sec:1,line:"Five makeovers. Who are you? Nobody knows. Not even you."},
  {id:"mute",n:"Muted the Announcer",how:"Turn the sound off",gold:5,test:p=>C(p,"mutes")>=1,sec:1,line:"You muted the show. The announcer is still talking. You just can't hear it. That's worse."},
  {id:"ideas1",n:"Taking Suggestions",how:"Use a quest idea",gold:10,test:p=>C(p,"ideasUsed")>=1,line:"You took a suggestion. The suggestion box is thrilled. It's never been used."},
  {id:"ideas25",n:"Idea Machine",how:"Use 25 quest ideas",gold:40,test:p=>C(p,"ideasUsed")>=25,line:"Twenty-five ideas used. You've outsourced your ambition. Efficient."},
  {id:"ko3",n:"Frequent Respawner",how:"Get knocked out 3 times",gold:10,test:p=>C(p,"kos")>=3,sec:1,line:"Three knockouts. The respawn point has a welcome mat with your name."},
  {id:"prize5",n:"Treat Yourself (Repeatedly)",how:"Claim 5 real-world prizes",gold:30,test:p=>(p.claims||0)>=5,line:"Five real prizes. The game is now paying for your snacks. Sort of."},
  {id:"clutch",n:"Down to the Wire",how:"Kill a Floor boss on the floor's final day",box:"gold",test:p=>C(p,"clutch")>=1,line:"Final day, final boss, final seconds. The producers fainted."},
  {id:"ach25",n:"Achievement Hunter",how:"Unlock 25 achievements",gold:25,test:p=>Object.keys(p.ach||{}).length>=25,line:"Twenty-five achievements. Each one cheaper than the last."},
  {id:"ach50",n:"Achievement Addict",how:"Unlock 50 achievements",box:"silver",test:p=>Object.keys(p.ach||{}).length>=50,line:"Fifty achievements. The System is handing these out like candy. Diabetic candy."},
  {id:"ach100",n:"The System Is Concerned",how:"Unlock 100 achievements",box:"gold",test:p=>Object.keys(p.ach||{}).length>=100,line:"A hundred achievements. The System has flagged you for review. Keep going."},
  {id:"achall",n:"Platinum Trophy (Unofficial)",how:"Unlock every other achievement",box:"legendary",test:p=>ACH.every(x=>x.id==="achall"||(p.ach||{})[x.id]),line:"Every achievement. There is no trophy. There was never a trophy. We're so proud."}];
