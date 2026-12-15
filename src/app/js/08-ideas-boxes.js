/* ---------- Quest ideas ----------
   A suggestion sits under the quest bar and changes every few seconds. Tap it to drop the text into
   the bar (where auto-sort fills in the rest), then tap Add. Ideas come from Claude once a day, the
   first time you tap into the quest bar, shaped by your history, your weakest stat, the day and the
   floor theme. Without Claude, a built-in list leans on your weakest stat. */
const IDEA_BANK=(()=>{const raw={"STR": ["Take out the trash|q|a|x", "Run one load of laundry|m|a|x", "Fold and put away the laundry 20m|m|e|x", "Empty the dishwasher|q|m|x", "Wipe down the kitchen counters|q|e|x", "Clean out the fridge|m|a|k", "Vacuum the living room|m|a|x", "Mop the kitchen floor|m|a|k", "Change the bed sheets|m|a|k", "Scrub the bathroom sink|q|a|x", "Clean the shower 30m|m|a|k", "Clear off one shelf|q|a|x", "Declutter one drawer 15m|q|a|x", "Sort the mail pile|q|e|x", "Take the recycling out|q|a|x", "Do a grocery run|m|a|x", "Pick up the dry cleaning|q|d|w", "Return that thing you keep meaning to return|m|d|x", "Wash the car|m|d|k", "Clean out the car|m|d|k", "Check the tire pressure|q|d|x", "Mow the lawn|b|d|k", "Pull weeds for 15m|q|d|k", "Water the plants|q|m|x", "Rake the leaves|b|d|k", "Organize the garage for 30m|m|d|k", "Fix the squeaky door|q|a|k", "Replace a burnt-out bulb|q|a|x", "Tighten the loose cabinet handle|q|a|x", "Meal prep lunches for the week|b|a|k", "Cook dinner at home tonight|m|e|x", "Make a grocery list|q|a|x", "Clean the microwave|q|a|x", "Dust the shelves 15m|q|a|x", "Wipe the bathroom mirror|q|a|x", "Put away everything piled on the chair|q|e|x", "Clean the stovetop|q|e|x", "Tidy the entryway|q|a|x", "Drop off a bag of donations|m|d|k", "Shred old papers 15m|q|a|x", "Clean out the junk drawer|m|a|k", "Unload the car|q|a|x", "Sweep the porch|q|d|x", "Wash the pet bowls|q|a|x", "Deep clean the kitchen|b|a|k", "Hang that picture finally|m|a|k", "Organize the closet 30m|m|a|k", "Clear the kitchen table|q|e|x"], "INT": ["Plan tomorrow's top three tasks|q|e|w", "Clear 10 emails from the inbox|q|m|w", "Review this week's calendar|q|m|x", "Pay one bill|q|a|x", "Check the bank account|q|a|x", "Update the budget 20m|m|a|x", "Cancel a subscription you don't use|q|a|x", "Read 20 pages|m|e|x", "Write down three goals for the month|q|a|x", "Back up your phone photos|q|a|x", "File that paperwork|q|a|w", "Renew anything that's about to expire|q|a|w", "Research something you've been curious about 20m|m|a|x", "Learn one new keyboard shortcut|q|a|w", "Organize your computer files 15m|q|a|w", "Unsubscribe from five email lists|q|a|x", "Plan meals for the week|q|a|k", "Delete three dead quests from your list|q|a|x", "Draft that email you've been putting off|q|a|w", "Update your resume 30m|m|a|k", "Read an article you saved|q|a|x", "Watch one tutorial|m|a|x", "Plan next week 20m|m|e|k", "Check your credit card statement|q|a|x", "Set up autopay for one bill|q|a|x", "Compare prices on something you need|q|a|x", "Sort out one trip detail you've been putting off|m|a|x", "Write up notes from today's meeting|q|d|w", "Clean up your inbox folders|m|a|w", "Update passwords on two accounts|q|a|x", "Fill out that form you've been ignoring|m|a|w", "Study for 25m|m|a|x", "Read the news for 10m|q|m|x", "Brainstorm ideas for a project 15m|q|a|x", "Outline your next big project|m|a|x", "Review your goals for the week|q|m|w", "Set three priorities for today|q|m|w", "Pack tomorrow's work bag|q|e|w", "Write a to-do list for the weekend|q|e|w", "Read one chapter of a book|m|e|x", "Do a crossword or a puzzle|q|e|x", "Look up a recipe to try this week|q|a|x", "Track down that missing package|q|a|x", "Go through your receipts|m|a|k", "Archive old documents 15m|q|a|x", "Plan something fun for the weekend|q|a|w"], "CON": ["Drink a full glass of water|q|a|x", "Stretch for 10m|q|a|x", "Go for a 15m walk|q|a|x", "Go to bed 30 min early tonight|q|e|x", "Eat a real lunch|q|d|x", "Take your vitamins|q|m|x", "Do a 20m workout|m|a|x", "Go to the gym|b|a|x", "Take a 20m nap|m|d|k", "Meditate for 5m|q|a|x", "Floss tonight|q|e|x", "Do 20 push-ups|q|a|x", "Go for a run|m|m|x", "Eat a vegetable with dinner|q|e|x", "Make a doctor's appointment|q|d|w", "Book a dentist cleaning|q|d|w", "Refill your prescription|q|a|x", "Do your skincare routine|q|e|x", "Take a lunch break away from the screen|q|d|w", "Spend 10m outside|q|d|x", "Do a quick yoga session 15m|q|m|x", "Get a haircut|m|a|x", "Put the phone away an hour before bed|q|e|x", "Journal for 10m|q|e|x", "Take a long hot shower|q|e|x", "Pack a healthy snack|q|m|w", "Stand up and stretch once an hour today|q|m|w", "Take a walk after dinner|q|e|x", "Do a 5m breathing exercise|q|a|x", "Cook a healthy breakfast|q|m|k", "Be in bed by 11|q|e|x", "Do a mobility routine 15m|q|a|x", "Ride your bike for 30m|m|d|k", "Go for a hike|b|d|k", "Do 10 minutes of core work|q|a|x", "Take a real rest day|q|a|k", "Fill your water bottle for tomorrow|q|e|x", "Spend an hour away from screens|m|e|k", "Go for a swim|m|d|k", "Book a yearly physical|q|d|w", "Try a new healthy recipe|m|e|k", "Eat breakfast|q|m|x", "Do a 7m workout|q|m|x", "Lie on the floor and stretch your back 10m|q|e|x", "Get some morning sunlight|q|m|x", "Stop caffeine after 2pm today|q|m|x"], "DEX": ["Practice scales for 15m|q|a|x", "Learn one new riff 20m|m|a|x", "Practice your instrument for 30m|m|a|x", "Sketch something for 10m|q|a|x", "Tidy your workspace 10m|q|a|x", "Restring a guitar|m|a|x", "Edit a video for 30m|m|a|x", "Record a rough demo|b|a|k", "Work on a craft project 30m|m|a|k", "Learn one whole song|b|a|k", "Practice a tricky passage slowly 20m|m|a|x", "Clean and oil your gear|m|a|k", "Draw a quick doodle|q|a|x", "Take five good photos|m|d|x", "Organize your photo library 20m|m|a|x", "Practice typing for 10m|q|a|x", "Fix something with your hands|m|a|k", "Build a small project|b|a|k", "Paint for 30m|m|a|k", "Sew on that missing button|q|a|x", "Tune all your instruments|q|a|x", "Transcribe a short riff|m|a|x", "Practice with a metronome 15m|q|a|x", "Design a graphic for 30m|m|a|x", "Write down a song idea|m|e|x", "Learn a card trick|m|a|k", "Work on a jigsaw puzzle 20m|m|e|x", "Build a model kit for 30m|m|a|k", "Practice sight-reading 10m|q|a|x", "Learn a new chord|q|a|x", "Edit one photo carefully|q|a|x", "Make a thumbnail|m|a|x", "Share a project you finished|q|a|x", "Sharpen one skill for 20m|m|a|x", "Practice drawing hands 15m|q|a|x", "Try a new technique on your instrument|m|a|x", "Fix a wobbly piece of furniture|m|a|k", "Knit or crochet for 20m|m|e|x", "Back up your project files|q|a|x", "Organize your sheet music|q|a|x", "Do an ear-training exercise 10m|q|a|x", "Write eight bars of something new|m|e|x", "Clean your keyboard and mouse|q|a|x", "Practice a speedrun of a hard section 15m|q|a|x", "Learn to tie a new knot|q|a|x", "Try a new recipe technique|m|e|k"], "CHA": ["Text a friend you haven't talked to in a while|q|a|x", "Call a family member|q|e|x", "Send someone a thank-you note|q|a|x", "Reply to one message you've been avoiding|q|a|x", "Plan a hangout with friends|q|a|x", "Wish someone a happy birthday|q|a|x", "Compliment a coworker|q|d|w", "Check in on a friend who's been quiet|q|a|x", "Walk the dog|m|a|x", "Play with your pet for 10m|q|a|x", "Brush the dog|q|a|k", "Book the vet appointment|q|d|w", "Invite someone over for dinner|m|e|k", "Return a missed call|q|d|x", "Write a review for a local business|q|a|x", "Go to a community event|b|a|k", "Send a voice message to a friend|q|a|x", "Introduce two people who should meet|q|a|x", "Plan a date night|q|a|x", "Catch up on the group chat|q|a|x", "Thank someone who helped you this week|q|a|w", "Message an old coworker|q|a|x", "Share something useful with a friend|q|a|x", "Call a grandparent|q|e|k", "Say yes to one invitation|q|a|x", "Set up coffee with someone|q|a|w", "Send a meme to cheer someone up|q|a|x", "Mail a postcard to someone|q|a|x", "Have dinner with no phones at the table|m|e|x", "Ask someone how their day really went|q|e|x", "Plan a game night|m|a|w", "Volunteer for an hour|b|a|k", "Pick up a small gift for someone|m|a|x", "Follow up on last week's conversation|q|a|w", "Organize a group outing|m|a|x", "Answer all your unread texts|q|a|x", "Make weekend plans with someone|q|a|w", "Congratulate someone on a win|q|a|x", "Send a check-in text to a sibling|q|a|x", "Take your pet somewhere new|m|d|k", "Give your pet a bath|m|a|k", "Teach someone something you know|m|a|x", "Leave a kind comment for a creator you like|q|a|x", "Reconnect with an old friend|q|a|x", "Sit with someone and actually listen 15m|q|e|x", "Write a note to someone who'd love to hear from you|q|a|x"]};const out=[];for(const k in raw)for(const line of raw[k]){const [t,z,tm,dy]=line.split("|");out.push({t,s:k,z,tm,dy});}return out;})();
/* Career idea packs: picked in the quest bar ("Your work"). Format title|size|time|day|stat. */
const CAREERS={
  it:{n:"IT & tech support",ideas:[
"Close out three help desk tickets|m|a|w|INT","Reply to the oldest open ticket|q|m|w|CHA","Triage the ticket queue 15m|q|m|w|INT","Reset that locked-out user's password|q|a|w|CHA",
"Image five Chromebooks|m|a|w|STR","Re-image the loaner laptop cart|b|a|w|STR","Swap the failing projector bulb|q|a|w|STR","Fix the classroom display that won't mirror|m|a|w|DEX",
"Run patch updates on the staff laptops|m|a|w|INT","Check last night's backups actually ran|q|m|w|INT","Test a restore from backup|m|a|w|INT","Review the firewall and content filter logs 15m|q|a|w|INT",
"Audit admin accounts for anyone who left|m|a|w|INT","Offboard a departed staff account|q|a|w|INT","Onboard the new hire's accounts and laptop|m|a|w|CHA","Update the device inventory spreadsheet|m|a|w|INT",
"Tag and log the new hardware shipment|m|a|w|STR","Check the toner and printer queue|q|m|w|STR","Unjam the copier everyone pretends is fine|q|a|w|STR","Label and tidy one network closet|b|a|w|STR",
"Trace and label one mystery cable|q|a|w|DEX","Replace a cracked Chromebook screen|m|a|w|DEX","Re-crimp a bad Ethernet cable|q|a|w|DEX","Walk the building and check every Wi-Fi access point|m|a|w|STR",
"Write a how-to doc for a ticket you keep getting|m|a|w|INT","Update the IT knowledge base article|q|a|w|INT","Document one undocumented password or process|q|a|w|INT","Send the staff a short tech tip email|q|a|w|CHA",
"Check in with a teacher about their classroom tech|q|a|w|CHA","Stand-up with the IT team 15m|q|m|w|CHA","Prep the auditorium AV for the event|b|a|w|STR","Test the bell and PA system|q|m|w|INT",
"Renew a software license before it lapses|q|a|w|INT","Review the MDM for devices that stopped checking in|m|a|w|INT","Push the new app to student iPads|m|a|w|INT","Run the phishing awareness test|m|a|w|INT",
"Turn on MFA for one more group|m|a|w|INT","Check the UPS batteries in the server room|q|a|w|STR","Clear out the e-waste pile|m|a|w|STR","Get a quote for the next hardware refresh|q|a|w|CHA",
"Plan summer device refresh|b|a|w|INT","Update the staff and student account rosters|m|a|w|INT","Study for a certification 30m|m|e|x|INT","Practice a lab for 20m|m|e|x|INT",
"Close every browser tab you don't need|q|a|w|INT","Eat lunch away from the help desk|q|d|w|CON"]},
  teach:{n:"Teaching",ideas:[
"Grade one class set|m|a|w|INT","Enter grades into the gradebook|q|a|w|INT","Write next week's lesson plans|b|a|x|INT","Make copies for tomorrow|q|m|w|STR","Reply to two parent emails|q|a|w|CHA",
"Call a parent with good news|q|d|w|CHA","Update the class website|q|a|w|INT","Reset and tidy the classroom 15m|q|d|w|STR","Prep materials for tomorrow's lab|m|d|w|DEX","Write a quick exit-ticket question|q|a|w|INT",
"Plan the next unit's assessment|m|a|x|INT","Check in with a student who's struggling|q|a|w|CHA","Fill out the attendance and lunch counts|q|m|w|INT","Return graded work|q|a|w|CHA","Update the seating chart|q|a|w|INT",
"Order classroom supplies|q|a|w|INT","Put up a new bulletin board|m|a|w|DEX","Write sub plans in case you need them|m|a|w|INT","Log a parent contact|q|a|w|INT","Leave school by 4:30 today|q|d|w|CON"]},
  office:{n:"Office & admin",ideas:[
"Reach inbox zero for today|m|d|w|INT","Prep the agenda for tomorrow's meeting|q|a|w|INT","Send the meeting recap|q|a|w|CHA","Update the project tracker|q|a|w|INT","Book the conference room|q|a|w|INT",
"File this week's expense report|q|a|w|INT","Process the invoices in the queue|m|a|w|INT","Follow up on an unanswered request|q|a|w|CHA","Clean up the shared drive folder|m|a|w|INT","Update the team calendar|q|m|w|INT",
"Order office supplies|q|a|w|INT","Draft the weekly status update|m|a|w|INT","Schedule the next one-on-one|q|a|w|CHA","Proofread and send that report|m|a|w|INT","Block focus time on your calendar|q|m|w|INT"]},
  dev:{n:"Software & web",ideas:[
"Review one pull request|m|a|w|INT","Write tests for the thing you just shipped|m|a|w|INT","Fix one bug from the backlog|m|a|w|INT","Update a dependency|q|a|w|INT","Refactor one ugly function|m|a|w|INT",
"Write the README nobody wrote|m|a|w|INT","Delete dead code 20m|q|a|w|INT","Reply to the code review comments|q|a|w|CHA","Groom the backlog 20m|m|a|w|INT","Pair with a teammate 30m|m|a|w|CHA",
"Profile one slow page|m|a|w|INT","Clean up stale branches|q|a|w|INT","Write the postmortem|m|a|w|INT","Ship something small today|m|a|w|DEX","Close your laptop at a sane hour|q|e|w|CON"]},
  health:{n:"Healthcare",ideas:[
"Finish charting before you leave|m|d|w|INT","Restock your supplies|q|a|w|STR","Complete one CE module|m|a|x|INT","Review tomorrow's schedule|q|e|w|INT","Hand off cleanly to the next shift|q|a|w|CHA",
"Renew your certification paperwork|q|a|x|INT","Drink water between patients|q|a|w|CON","Eat an actual meal on shift|q|d|w|CON","Return a patient call|q|a|w|CHA","Wipe down and check your equipment|q|a|w|STR"]},
  trades:{n:"Trades & field work",ideas:[
"Restock the truck|m|m|w|STR","Write up today's job invoices|q|e|w|INT","Sharpen and oil your tools|m|a|k|DEX","Send a quote to a customer|q|a|w|CHA","Order parts for next week|q|a|w|INT",
"Clean out the work van|m|a|k|STR","Log hours and mileage|q|e|w|INT","Call back a lead|q|a|w|CHA","Organize the parts bins|m|a|k|STR","Inspect your safety gear|q|m|w|CON"]},
  creative:{n:"Creative & content",ideas:[
"Edit one video for 45m|b|a|x|DEX","Write a script outline|m|a|x|INT","Batch three thumbnails|m|a|x|DEX","Reply to 10 comments|q|a|x|CHA","Schedule this week's posts|q|a|x|INT",
"Back up the raw footage|q|a|x|INT","Pitch one brand or collab|q|a|w|CHA","Record a rough take|m|a|x|DEX","Check your analytics 10m|q|a|x|INT","Send an invoice for finished work|q|a|w|INT"]},
  retail:{n:"Retail & service",ideas:[
"Face and restock one aisle|m|a|x|STR","Count the drawer|q|e|x|INT","Write the shift handoff notes|q|e|x|INT","Clean the break room|q|a|x|STR","Learn one new product well|q|a|x|INT",
"Ask for the shift swap you need|q|a|x|CHA","Update your availability|q|a|x|INT","Pack a real meal for your shift|q|m|x|CON"]},
  student:{n:"Student",ideas:[
"Do one problem set|b|a|x|INT","Review notes for 25m|m|a|x|INT","Make flashcards for one chapter|m|a|x|INT","Email the professor your question|q|a|w|CHA","Start the essay outline|m|a|x|INT",
"Go to office hours|m|d|w|CHA","Check the syllabus for due dates|q|a|x|INT","Form or join a study group|q|a|x|CHA","Submit an assignment early|q|a|x|INT","Pack your bag tonight|q|e|w|STR"]},
  home:{n:"Running a household",ideas:[
"Sign the permission slips|q|e|x|INT","Pack tomorrow's lunches|q|e|w|STR","Plan the week's carpools|q|a|k|INT","Book the kid's checkup|q|d|w|CHA","Sort the outgrown clothes|m|a|k|STR",
"Do the family calendar for the week|q|e|k|INT","Restock the household basics|m|a|x|STR","Read with the kids 20m|m|e|x|CHA"]}};
for(const k in CAREERS)for(const line of CAREERS[k].ideas){const [t,z,tm,dy,st]=line.split("|");IDEA_BANK.push({t,s:st,z,tm,dy,c:k});}
const jobOf=()=>(player&&CAREERS[player.job])?player.job:null;
let ideaList=null,ideaIdx=0,ideaLoading=false,ideaAsked=false;
function openTitles(){return new Set(tasks.filter(t=>!t.done).map(t=>t.title.toLowerCase().trim()));}
function markIdeaUsed(t){bump("ideasUsed");prefs.ideaSeen=[t].concat((prefs.ideaSeen||[]).filter(x=>x!==t)).slice(0,150);savePrefs();}
/* Pick ideas that fit the moment: your weakest stats first, the time of day, weekday vs weekend, the
   floor theme, plus the odd one-off quest you finished a while back ("Again:"). */
function pickIdeas(n){
  const now=new Date(),h=now.getHours(),tod=h<12?"m":h<17?"d":"e",wk=[0,6].includes(now.getDay())?"k":"w";
  const open=openTitles(),seen=new Set(prefs.ideaSeen||[]),th=themeOf();
  const order=Object.keys(STATS).sort((a,b)=>((player.stats||{})[a]||0)-((player.stats||{})[b]||0));const weak={};order.forEach((k,i)=>weak[k]=4-i);
  const r=srand("ideas|"+today()+"|"+(prefs.ideaSalt||0));
  const job=jobOf();
  const bank=IDEA_BANK.filter(x=>!open.has(x.t.toLowerCase())&&!seen.has(x.t)&&(!x.c||x.c===job)).map(x=>{let sc=weak[x.s]*1.2+r()*3.2+(x.c?.3:0);
    if(x.tm===tod)sc+=2;else if(x.tm!=="a")sc-=3;
    if(x.dy===wk)sc+=1.5;else if(x.dy!=="x")sc-=2.5;
    if(x.z==="q")sc+=.8;
    if(th){if(th.id==="speed"&&x.z==="q")sc+=2;if(th.id==="haunted"&&tod==="e")sc+=1;if(th.id==="petday"&&/pet|dog|cat|vet/i.test(x.t))sc+=4;if(th.id==="arena"&&x.z==="b")sc+=1.5;if(th.id==="market"&&/buy|gift|grocer/i.test(x.t))sc+=2;}
    return {t:x.t,src:"bank",sc};}).sort((a,b)=>b.sc-a.sc);
  const td=today(),again=[],seenT=new Set();
  tasks.filter(t=>t.done&&!t.repeatOf&&t.doneAt&&t.title).sort((a,b)=>b.doneAt-a.doneAt).forEach(t=>{const d=daysBetween(dayOf(t.doneAt),td),k=t.title.toLowerCase();
    if(d>=4&&d<=45&&!open.has(k)&&!seenT.has(k)&&!seen.has(t.title)){seenT.add(k);again.push({t:t.title,src:"again"});}});
  const out=[];let a=0;
  for(const x of bank.slice(0,n)){out.push(x);if(out.length%4===3&&again[a])out.push(again[a++]);}
  return out.slice(0,n);
}
async function loadIdeas(force){
  if(prefs.ideas===false||ideaLoading)return;
  const td=today(),c=prefs.ideaCache;
  if(!force&&c&&c.day===td&&c.list&&c.list.length){ideaList=c.list.map(t=>({t,src:"ai"})).concat(pickIdeas(10));renderIdeas();return;}
  if(prefs.ai!==true)return;
  const sample=await getSample();if(!sample)return;
  ideaLoading=true;renderIdeas();
  const done=tasks.filter(t=>t.done&&t.title).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0)).slice(0,20).map(t=>`- ${t.title.slice(0,60)} (${t.stat})`).join("\n");
  const open=tasks.filter(t=>!t.done).slice(0,25).map(t=>`- ${t.title.slice(0,60)}`).join("\n");
  const lv=Object.keys(STATS).map(k=>`${STATS[k].n} ${lvlOf(player,k)}`).join(", ");
  const th=themeOf();const now=new Date();
  const prompt=`Suggest quests (to-do items) for a person using a gamified to-do list. It's ${now.toLocaleDateString(undefined,{weekday:"long"})} ${now.getHours()<12?"morning":now.getHours()<17?"afternoon":"evening"}.
${jobOf()?`They work in ${CAREERS[jobOf()].n}; include two or three quests from that job. `:""}Their stat levels: ${lv}. Lean toward their lowest stats (Strength = chores and errands, Intelligence = work, study and admin, Constitution = health and self-care, Dexterity = practice, music and crafts, Charisma = people, calls and pets).${th&&th.id!=="lobby"?` This week's floor rule: ${th.boon}.`:""}
${done?`Things they've finished recently (match their life and style):\n${done}\n`:""}${open?`Already on their list (do NOT repeat these):\n${open}\n`:""}
Write 10 short, concrete, doable quests in their world, 3 to 9 words each, phrased as actions. Mix sizes: mostly quick wins, a couple of bigger ones. Where useful add a time like "15m" or a day like "tomorrow". No numbering, no emoji.
Reply with only a JSON array of strings.`;
  try{
    const r=await sample.json(prompt,{modelTier:"quick",cache:force?false:true});
    const opn=openTitles();
    const list=(Array.isArray(r)?r:[]).filter(x=>typeof x==="string").map(x=>x.replace(/\s+/g," ").trim().slice(0,80)).filter(x=>x&&!opn.has(x.toLowerCase())).slice(0,12);
    if(list.length){ideaList=list.map(t=>({t,src:"ai"})).concat(pickIdeas(10));ideaIdx=0;prefs.ideaCache={day:td,list};savePrefs();}
  }catch(e){if(e&&(e.code==="not_granted"||e.code==="sampling_disabled"||e.code==="not_declared"))samplePromise=Promise.resolve(null);}
  ideaLoading=false;renderIdeas();
}
function currentIdea(){
  if(!ideaList||!ideaList.length||(!ideaList.ready&&loadedT)){ideaList=pickIdeas(16);ideaList.ready=loadedT;ideaIdx=0;}
  if(!ideaList.length)return null;
  return ideaList[ideaIdx%ideaList.length];
}
/* Shrink the placeholder until it fits the box (17px down to 12px), then let it trail off with an ellipsis. */
let phCanvas=null;
const PH_FIT=new Map(); // placeholder text + box width → font size (v3.27.0: measuring text cost ~80 ms at startup on a phone)
function fitPlaceholder(inp,bare){try{
  const ck=inp.clientWidth+"|"+inp.placeholder+"|"+(bare||"");const hit=PH_FIT.get(ck);
  if(hit){if(hit.ph)inp.placeholder=hit.ph;inp.style.setProperty("--phfs",hit.fs+"px");return;}
  const cs=getComputedStyle(inp),w=inp.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-2;if(w<=0)return;
  phCanvas=phCanvas||document.createElement("canvas");const g=phCanvas.getContext("2d");let fs=17;
  const fits=(t,f)=>{g.font=`${cs.fontWeight} ${f}px ${cs.fontFamily}`;return g.measureText(t).width<=w;};
  // an idea that won't fit at full size drops its "e.g." first, then shrinks
  if(bare&&!fits(inp.placeholder,17))inp.placeholder=bare;
  for(;fs>12;fs-=.5)if(fits(inp.placeholder,fs))break;
  PH_FIT.set(ck,{fs,ph:inp.placeholder});if(PH_FIT.size>60)PH_FIT.delete(PH_FIT.keys().next().value);
  inp.style.setProperty("--phfs",fs+"px");}catch(e){}}
addEventListener("resize",()=>{const i=$("q-title"),d=i&&$("ideaRow")&&!$("ideaRow").hidden&&currentIdea();if(i){if(d)i.placeholder="e.g. "+d.t;fitPlaceholder(i,d?d.t:null);}});
function renderIdeas(){
  const el=$("ideaRow"),inp=$("q-title");if(!el||!inp)return;
  if(prefs.ideas===false||!playerExists&&!tasks.length){el.hidden=true;inp.placeholder="New quest… try “call mom tomorrow 15m”";fitPlaceholder(inp);return;}
  const idea=currentIdea();
  if(!idea||inp.value.trim()){el.hidden=true;return;}
  el.hidden=false;
  const key=idea.t+"|"+idea.src+"|"+ideaLoading+"|"+(player&&player.job||"");if(el.dataset.k===key)return;el.dataset.k=key;
  el.innerHTML=`<span class="idea-k" aria-hidden="true">${idea.src==="ai"?"✨":idea.src==="again"?"↺":"💡"}</span><button type="button" class="idea${idea.src==="again"?" again":""}" id="ideaUse" title="Tap to put this in the quest bar">${esc(idea.t)}</button>
    <button type="button" class="idea-next" id="ideaNext" aria-label="Show another idea" title="Another idea">${ideaLoading?"…":"↻"}</button>
    ${playerExists?`<select class="idea-job" id="ideaJob" aria-label="Your line of work, for quest ideas" title="Your line of work: adds job quests to the ideas"><option value="">💼 Any job</option>${Object.keys(CAREERS).map(k=>`<option value="${k}"${player.job===k?" selected":""}>${esc(CAREERS[k].n)}</option>`).join("")}</select>`:""}`;
  if($("ideaJob"))$("ideaJob").onchange=e=>{player.job=e.target.value||null;persist();ideaList=null;ideaIdx=0;if(prefs.ideaCache){prefs.ideaCache=null;savePrefs();}renderIdeas();};
  inp.placeholder="e.g. "+idea.t;fitPlaceholder(inp,idea.t);
  $("ideaUse").onclick=()=>{inp.value=idea.t;inp.dispatchEvent(new Event("input",{bubbles:true}));inp.focus();try{inp.setSelectionRange(idea.t.length,idea.t.length);}catch(e){}
    markIdeaUsed(idea.t);ideaList=ideaList.filter(x=>x.t!==idea.t);
    if(idea.src==="ai"&&prefs.ideaCache){prefs.ideaCache.list=prefs.ideaCache.list.filter(x=>x!==idea.t);savePrefs();}
    el.hidden=true;};
  $("ideaNext").onclick=()=>{ideaIdx++;
    if(ideaList&&ideaIdx>=ideaList.length){ideaIdx=0;prefs.ideaSalt=(prefs.ideaSalt||0)+1;savePrefs();ideaList=null;
      if(prefs.ai===true)loadIdeas(true);}
    renderIdeas();};
}
// rotate every 9 seconds while the bar is empty and not being used
liveEvery(()=>{try{const inp=$("q-title");if(!inp||inp.value.trim()||document.activeElement===inp||document.visibilityState!=="visible")return;
  const row=$("ideaRow");if(row&&row.matches(":hover"))return;ideaIdx++;renderIdeas();}catch(e){}},9000);

/* ---------- Floor 3 selection booth ---------- */
const rcUnlocked=()=>playerExists&&floorOf()>=3;
const rcDone=()=>!!(player.race&&player.cls);
function weightedPick(r,items,w,n){
  const pool=items.map(x=>({x,w:w(x)})),out=[];
  while(out.length<n&&pool.length){const tot=pool.reduce((a,b)=>a+b.w,0);let v=r()*tot,i=0;for(;i<pool.length-1;i++){if((v-=pool[i].w)<0)break;}out.push(pool[i].x);pool.splice(i,1);}
  return out;
}
function statShare(k){const st=player.stats||{},tot=Object.keys(STATS).reduce((a,x)=>a+(st[x]||0),0);return tot?(st[k]||0)/tot:.2;}
/* How well a class matches your actual history, 0 to 1. Used to tilt the offer toward how you play. */
function classFit(id){
  const done=tasks.filter(t=>t.done),n=Math.max(1,done.length);let c=0;
  if(id==="necro")c=done.filter(t=>t.late).length;
  else if(id==="monk")c=done.filter(t=>t.doneAt&&new Date(t.doneAt).getHours()<9).length;
  else if(id==="rogue")c=done.filter(t=>t.est>0&&t.est<=15).length;
  else if(id==="paladin")c=done.filter(t=>t.est>=90).length;
  else if(id==="warlock")c=done.filter(t=>t.due&&!t.late).length;
  else if(id==="druid")c=done.filter(t=>t.repeatOf).length;
  else if(id==="ranger")c=player.onTargetCount||0;
  else if(id==="hunter")c=(player.bounties||0)*3;
  else if(id==="bard")c=(player.sponsorsTaken||0)*3+(player.viewers||0)/50000;
  else if(id==="berserker"){const ts=done.map(t=>t.doneAt||0).sort((a,b)=>a-b);for(let i=1;i<ts.length;i++)if(ts[i]-ts[i-1]<18e5)c++;}
  else c=n*.25;
  return Math.min(1,c/n);
}
function rollPicks(kind,salt){
  const r=srand(kind+"|"+(player.created||player.name)+"|"+floorOf()+"|"+salt);
  return (kind==="race"?weightedPick(r,RACES,x=>1+4*Math.max(...Object.keys(x.mods).filter(k=>x.mods[k]>0).map(statShare)),3)
    :weightedPick(r,CLASSES,x=>1+4*classFit(x.id),3)).map(x=>x.id);
}
function rerollPicks(kind){
  const pk=player.pick;if(!pk)return;
  if(kind==="race"){if(pk.rr||player.race)return;pk.rr=true;pk.races=rollPicks("race",1);}
  else{if(pk.rc||player.cls)return;pk.rc=true;pk.classes=rollPicks("class",1);}
  ui.confirmPick=null;say("reroll",{});
  persist();render();
}
function confirmPick(){
  const c=ui.confirmPick;ui.confirmPick=null;if(!c||!player.pick)return;
  if(c.kind==="race"&&!player.race&&c.id==="human"){const hs=(ui.hStats||[]).filter(k=>STATS[k]);if(hs.length!==2){render();return;}
    player.race="human";player.hmods={[hs[0]]:1,[hs[1]]:1};ui.hStats=[];pushEvent("Stayed human");}
  else if(c.kind==="race"&&!player.race&&player.pick.races.includes(c.id)){player.race=c.id;pushEvent(`Became a ${raceOf().n}`);}
  else if(c.kind==="class"&&!player.cls&&player.pick.classes.includes(c.id)){player.cls=c.id;pushEvent(`Took the ${classOf().n} class`);try{spellTick();}catch(e){}}
  else{render();return;}
  player.hp=Math.min(player.hp,maxHp(player));
  if(rcDone()){
    player.viewers=(player.viewers||0)+20000;
    say("chosen",{race:raceOf().n,cls:classOf().n});
    persist();render();
    showChosen();setTimeout(()=>checkAch(["chosen"]),400);
  }else{persist();render();}
}
function showChosen(){
  const R=raceOf(),C=classOf();
  document.querySelectorAll(".victory").forEach(n=>n.remove());
  const ov=document.createElement("div");ov.className="victory chosen";
  ov.innerHTML=`<div class="vcard" role="status" aria-live="assertive"><div class="label vkicker">Floor 3 · Selection complete</div>
    <div class="rc-name">${esc(player.name)}</div><div class="rc-big">${esc(R.n)}<span> · </span>${esc(C.n)}</div>
    <div class="rc-lines"><div><b>${esc(R.q)}:</b> ${esc(R.qd)}</div><div><b>Class perk:</b> ${esc(C.perk)}</div><div class="muted">+20K viewers tuned in for the reveal.</div></div>
    <div class="vskip">Click anywhere to continue</div></div>`;
  document.body.appendChild(ov);
  const close=()=>{document.removeEventListener("keydown",onKey);ov.remove();};
  const onKey=e=>{if(e.key==="Escape"||e.key==="Enter")close();};
  ov.onclick=close;document.addEventListener("keydown",onKey);
}
const modChips=m=>Object.keys(STATS).filter(k=>m[k]).map(k=>`<span class="rmod ${m[k]>0?"up":"down"}">${m[k]>0?"+":"−"}${Math.abs(m[k])} ${esc(STATS[k].n)}</span>`).join(" ");
function renderBooth(){
  const el=$("booth");if(!el)return;
  if(!rcUnlocked()||rcDone()||!player.pick){el.hidden=true;el.innerHTML="";return;}
  el.hidden=false;
  const kind=player.race?"class":"race",pk=player.pick;
  const ids=kind==="race"?[...pk.races,"human"]:pk.classes,used=kind==="race"?pk.rr:pk.rc,cp=ui.confirmPick;
  const hs=ui.hStats=(ui.hStats||[]).filter(k=>STATS[k]).slice(0,2);
  // A preview of you as this race (or with this class's sash), head and chest only.
  const prev=id=>{let v="";try{v=avatarSVG(Object.assign({},wearing(player),{look:player.look,style:"flat",pose:"ready",weapon:null},kind==="race"?{race:id}:{race:player.race,cls:id}))
    .replace('viewBox="0 0 300 420"','viewBox="62 4 176 226"');}catch(e){}return `<div class="rcprev print" aria-hidden="true">${v}</div>`;};
  const card=id=>{
    const x=kind==="race"?RACE_ALL.find(r=>r.id===id):CLASSES.find(c=>c.id===id),hum=id==="human";
    const sel=cp&&cp.kind===kind&&cp.id===id,ok=!hum||hs.length===2;
    const humPick=hum?`<div class="hpick"><span class="muted">${hs.length===2?"+1 to each:":`Pick two stats for +1 each (${hs.length}/2):`}</span><div class="mods">${Object.keys(STATS).map(k=>
      `<button type="button" class="rmod hs${hs.includes(k)?" up on":""}" data-hs="${k}" aria-pressed="${hs.includes(k)}">${hs.includes(k)?"+1 ":""}${esc(STATS[k].n)}</button>`).join("")}</div></div>`:"";
    return `<div class="rccard${sel?" sel":""}${hum?" human":""}">${prev(id)}<b class="rcn">${esc(x.n)}</b><i>${esc(x.line)}</i>
      ${kind==="race"?`${hum?humPick:`<div class="mods">${modChips(x.mods)}</div>`}<div class="perk"><b>${esc(x.q)}:</b> ${esc(x.qd)}</div>`:`<div class="perk">${esc(x.perk)}</div>`}
      ${sel?`<div class="confirm"><span>${ok?"Permanent. No take-backs.":"Pick two stats first."}</span><button class="btn gold sm" type="button" id="pickYes" ${ok?"":"disabled"}>Confirm</button><button class="btn ghost sm" type="button" id="pickNo">Cancel</button></div>`
        :`<button class="btn ${cp?"ghost ":"gold "}sm" type="button" data-pick="${id}">${hum?"Stay human":"Choose"}</button>`}</div>`;
  };
  el.innerHTML=`<div class="booth-top"><span class="ep-new">Floor 3</span><div><b class="booth-t">The selection booth is open</b>
      <span>Step ${kind==="race"?"1":"2"} of 2: choose your ${kind}. ${kind==="race"?"A race shifts your stat levels, adds a quirk and changes how you look for good. Or stay human.":`You're a ${esc(raceOf().n)}. Now pick a class: a perk that rewards how you work.`} Offers lean toward how you've actually been playing.</span></div></div>
    <div class="rccards">${ids.map(card).join("")}</div>
    <div class="booth-foot"><span class="muted">${used?"Reroll used.":"One reroll for this step."}</span><button class="btn ghost sm" type="button" id="rerollBtn" ${used?"disabled":""}>Reroll ${kind} offers</button></div>`;
  el.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{ui.confirmPick={kind,id:b.dataset.pick};render();});
  el.querySelectorAll("[data-hs]").forEach(b=>b.onclick=()=>{const k=b.dataset.hs,h=ui.hStats||[];
    ui.hStats=h.includes(k)?h.filter(x=>x!==k):[...h,k].slice(-2);ui.confirmPick={kind:"race",id:"human"};render();});
  const y=$("pickYes");if(y)y.onclick=confirmPick;
  const n=$("pickNo");if(n)n.onclick=()=>{ui.confirmPick=null;render();};
  $("rerollBtn").onclick=()=>rerollPicks(kind);
}
function renderRc(){
  const el=$("rc");if(!el)return;
  const R=raceOf(),C=classOf();
  if(!rcUnlocked()&&!R){
    const fl=playerExists?floorOf():1;
    el.innerHTML=`<div class="rclocked"><b>Locked until Floor 3</b><span>${playerExists?`You're on Floor ${fl}. ${3-fl} more floor${3-fl===1?"":"s"} to go.`:"Start the show to begin climbing."}</span>
      <span>When it opens you'll be offered 3 of ${RACES.length} races (or you can stay human) and 3 of ${CLASSES.length} classes, tilted toward how you actually play. One reroll each. Your race and class change how you look. The choice is permanent.</span></div>`;return;
  }
  if(!rcDone()){el.innerHTML=`<div class="rclocked"><b>The selection booth is open</b><span>${R?`Race: ${esc(R.n)}. Class still to choose.`:"Pick your race and class at the top of the board."}</span></div>`;return;}
  el.innerHTML=`<div class="rcdone"><div><span class="label">Race</span><b>${esc(R.n)}</b><i>${esc(R.line)}</i><div class="mods">${modChips(raceMods(player))}</div><div class="perk"><b>${esc(R.q)}:</b> ${esc(R.qd)}</div></div>
    <div><span class="label">Class</span><b>${esc(C.n)}</b><i>${esc(C.line)}</i><div class="perk">${esc(C.perk)}</div></div></div>`;
}

/* ---------- Recap episodes ---------- */
/* Every boss kill records a mini episode; the end of a floor records a full one. They wait in the
   Episode guide (last 10) until watched. Episodes are compact summaries, rebuilt into scenes on playback. */
function questsIn(from,to){return tasks.filter(t=>t.done&&t.doneAt>=from&&t.doneAt<=to+1000).map(t=>({t:t.title,xp:t.xpEarned||0,late:!!t.late,at:t.doneAt,stat:fixStat(t.stat)}));}
function lowPoint(from,to,qs){
  const evs=(player.events||[]).filter(e=>e.at>=from&&e.at<=to+1000);
  if(evs.some(e=>/Knocked out/.test(e.text)))return "You got knocked out by your own to-do list. On camera. In front of everyone.";
  const late=qs.filter(q=>q.late);
  if(late.length)return `"${late[0].t}" only got done after it went overdue. The audience remembers. The audience always remembers.`;
  const ts=qs.map(q=>q.at).sort((a,b)=>a-b);let gap=0;for(let i=1;i<ts.length;i++)gap=Math.max(gap,ts[i]-ts[i-1]);
  const gd=Math.floor(gap/864e5);
  if(gd>=2)return `You vanished for ${gd} days. Search parties were organized. Then canceled.`;
  if(evs.some(e=>/duplicate/.test(e.text)))return "A loot box handed you a duplicate. You sold it for scraps and pretended to be fine.";
  const od=tasks.filter(t=>isLate(t,today())).length;
  if(od)return `${od} quest${od===1?" is":"s are"} still rotting on the board as we speak.`;
  return "No low point. Suspicious. We're having the footage audited.";
}
function topStat(qs){const m={};qs.forEach(q=>{m[q.stat]=(m[q.stat]||0)+q.xp;});const k=Object.keys(m).sort((a,b)=>m[b]-m[a])[0];return k&&STATS[k]?STATS[k].n:null;}
function summarizeWindow(from,to){
  const qs=questsIn(from,to),sorted=qs.slice().sort((a,b)=>b.xp-a.xp);
  return {count:qs.length,xp:qs.reduce((a,q)=>a+q.xp,0),top:sorted.slice(0,5).map(q=>({t:q.t,xp:q.xp})),
    biggest:sorted[0]?{t:sorted[0].t,xp:sorted[0].xp}:null,low:lowPoint(from,to,qs),statTop:topStat(qs)};
}
function petBrief(){const a=activePet();return a?{name:a.name,k:a.key}:null;}
function pushEpisode(ep){
  player.epNo=(player.epNo||0)+1;
  Object.assign(ep,{id:newId(),no:player.epNo,at:Date.now(),watched:false});
  player.episodes=[ep].concat(player.episodes||[]).slice(0,10);
}
function makeEpisodes(kills){
  const b=player.boss;if(!b||!kills||!kills.length)return;
  const all=b.kills||[],prev=all[all.length-kills.length-1];
  const from=prev&&prev.at?prev.at:(b.startedAt||dayStartMs(b.week));
  const minis=kills.filter(k=>k.tier<TIERS.length-1);
  if(minis.length){
    const last=minis[minis.length-1];
    pushEpisode(Object.assign(summarizeWindow(from,Date.now()),{kind:"mini",floor:b.floor,title:`The Fall of ${last.name}`,
      kills:minis.map(k=>({tier:k.tier,name:k.name})),dmg:Math.max(0,(last.totalAt||0)-(prev&&prev.totalAt||0)),boxes:minis.map(k=>k.box.tier),
      next:b.defeated?null:{name:b.name,tier:b.tier,tag:BOSS_TAG[b.name]||"",unknown:hunting(b)},pet:petBrief()}));
  }
  if(kills.some(k=>k.tier===TIERS.length-1))makeFull(b,true);
  persist();
}
function makeFull(b,cleared){
  const from=b.startedAt||dayStartMs(b.week);
  const to=cleared?Date.now():dayStartMs(addDays(b.week,7));
  const nextName=bossNameFor(b.floor+1,0);
  pushEpisode(Object.assign(summarizeWindow(from,to),{kind:"full",floor:b.floor,cleared,
    title:cleared?`Floor ${b.floor} Finale: All Six Fall`:`Floor ${b.floor} Finale: The Stairwell Closes`,
    kills:(b.kills||[]).map(k=>({tier:k.tier,name:k.name})),reached:cleared?null:{tier:b.tier,name:b.name,hp:bossHp(b),max:b.maxHp,unknown:hunting(b)},
    dmg:b.total||0,boxes:(b.kills||[]).map(k=>TIERS[k.tier].box),
    next:{name:nextName,tier:0,tag:BOSS_TAG[nextName]||"",unknown:addDays(b.week,7)>=HUNT_FROM,floor:b.floor+1,theme:themeById(themeFor(b.floor+1)).n,themeLine:themeById(themeFor(b.floor+1)).bane},pet:petBrief(),viewers:{from:b.viewers0||0,to:player.viewers||0}}));
}

/* ---------- Episode player ---------- */
const CHAT_HANDLES=["goblin_gourmet","mimic_enjoyer","LurkerOnFloor2","deadline_denier","tortoise_truther","snack_goblin","boxopener9000","ModeratorUnpaid","crawlfan_77","stairwell_steve","chat_is_this_real","hp_bar_enjoyer"];
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function chatLines(ep){
  const big=ep.biggest&&ep.biggest.t,nb=ep.boxes.length;
  const pool=[
    ep.count>=8?`${ep.count} quests?? who IS this`:ep.count<=2?`${ep.count} quest${ep.count===1?"":"s"}. that's it. that's the episode`:`${player.name} actually cooking this week`,
    big?`"${big}" was CINEMA`:"where are the highlights i was promised",
    ep.cleared===false?"the stairwell just CLOSED on them lmaooo":"LET'S GOOOO",
    ep.pet?`${ep.pet.name} carried tbh`:"get a pet, coward",
    ep.boxes.includes("legendary")?"PLATINUM BOX. i am screaming":nb?`${nb} box${nb===1?"":"es"} and not one platinum. pain`:"zero boxes is crazy work",
    "first time watching, is it always this mid","W crawler","L crawler","respectfully, touch grass",
    ep.statTop?`${ep.statTop} main confirmed`:"stats? never heard of her",
    "the announcer is SO mean to them and i'm here for it","clip it. CLIP IT."];
  const hs=shuffle(CHAT_HANDLES);
  return shuffle(pool).slice(0,7).map((m,i)=>({h:hs[i%hs.length],m}));
}
function epScenes(ep){
  if(ep.kind==="talk")return talkScenes(ep);
  const sc=[],plural=(n,w)=>`${n} ${n===1?w:(/(x|ss)$/.test(w)?w+"es":w+"s")}`;
  sc.push({dur:ep.kind==="full"?4000:2200,html:`<div class="sc sc-title"><div class="ep-kicker">${ep.kind==="full"?"Previously, on":"Recap"}</div>
    <div class="ep-logo">The <span>Crawl</span></div><div class="ep-title">${esc(ep.title)}</div><div class="ep-sub">Episode ${ep.no} · Floor ${ep.floor}</div></div>`});
  if(ep.kind==="mini"){
    const k=ep.kills[ep.kills.length-1],hits=ep.top.length?ep.top:[{t:"Steps and odd jobs",xp:ep.dmg}];
    sc.push({dur:2600,html:`<div class="sc sc-mont"><div class="mont-boss"><div class="bossart">${bossSVG(k.name,false,{tier:k.tier})}</div><div class="mont-stamp">Down</div></div>
      <div class="mont-right"><div class="mont-hp"><b></b></div><div class="hits">${hits.slice(0,5).map((q,i)=>`<div class="hit" style="animation-delay:${.1+i*.2}s"><span>${esc(q.t)}</span><b>−${q.xp}</b></div>`).join("")}</div>
      <div class="mont-sum">${plural(ep.count,"quest")} · ${ep.dmg} damage${ep.kills.length>1?` · ${ep.kills.length} bosses down`:""}</div></div></div>`});
    if(ep.next)sc.push({dur:2200,html:ep.next.unknown?`<div class="sc sc-next"><div class="ep-kicker">Up next</div><div class="next-art bossart unknown">${bossSVG("",false,{tier:ep.next.tier,unknown:true})}</div>
      <div class="ep-title">???</div><div class="ep-sub">${esc(TIERS[ep.next.tier].n)} · somewhere deeper in the floor</div></div>`
      :`<div class="sc sc-next"><div class="ep-kicker">Up next</div><div class="next-art bossart">${bossSVG(ep.next.name,false,{tier:ep.next.tier})}</div>
      <div class="ep-title">${esc(ep.next.name)}</div><div class="ep-sub">${esc(TIERS[ep.next.tier].n)}${ep.next.tag?" · "+esc(ep.next.tag):""}</div></div>`});
    return sc;
  }
  const killed=new Set(ep.kills.map(k=>k.tier));
  sc.push({dur:5000,html:`<div class="sc sc-ladder"><div class="ep-kicker">${ep.cleared?"The whole ladder":"How far they got"}</div>
    <div class="lad">${TIERS.map((t,i)=>{const k=ep.kills.find(x=>x.tier===i),r=ep.reached&&ep.reached.tier===i;
      return `<div class="lcell${k?" dead":r?" alive":" none"}" style="animation-delay:${.15+i*.35}s"><div class="bossart">${k?bossSVG(k.name,true,{crop:true,tier:i}):r?(ep.reached.unknown?bossSVG("",false,{crop:true,tier:i,unknown:true}):bossSVG(ep.reached.name,false,{crop:true,tier:i})):""}</div><span>${esc(t.n.replace(" boss",""))}</span>${r?`<em>Escaped</em>`:""}</div>`;}).join("")}</div>
    <div class="mont-sum">${plural(ep.count,"quest")} · ${ep.dmg} damage · ${plural(killed.size,"boss")} down · ${plural(ep.boxes.length,"box")}</div></div>`});
  sc.push({dur:4000,html:`<div class="sc sc-high"><div class="ep-kicker">Slow-motion replay</div>
    ${ep.biggest?`<div class="high-q">${esc(ep.biggest.t)}</div><div class="high-n">−${ep.biggest.xp}</div><div class="ep-sub">The hardest hit of the floor</div>`
      :`<div class="high-q">No highlights.</div><div class="ep-sub">Literally none. The editors tried.</div>`}</div>`});
  sc.push({dur:4200,html:`<div class="sc sc-low"><div class="ep-kicker">Low point</div><div class="low-q">${esc(ep.low)}</div></div>`});
  const ch=chatLines(ep),v=ep.viewers||{from:0,to:player.viewers};
  sc.push({dur:4500,html:`<div class="sc sc-chat"><div class="chat-top"><span class="live">Live chat</span><span class="num">${fmtViewers(v.from)} → <b>${fmtViewers(v.to)}</b> viewers</span></div>
    <div class="chat">${ch.map((c,i)=>`<div class="cl" style="animation-delay:${.2+i*.45}s"><b>${esc(c.h)}</b> ${esc(c.m)}</div>`).join("")}</div></div>`});
  const nu=!!ep.next.unknown;
  sc.push({dur:4600,html:`<div class="sc sc-next"><div class="ep-kicker">Next time on The Crawl</div><div class="bubble">${esc(nu?"You won't see us coming.":BOSS_TAUNT[ep.next.name]||"You're next!")}</div><div class="next-art bossart${nu?" unknown":""}">${nu?bossSVG("",false,{tier:ep.next.tier,unknown:true}):bossSVG(ep.next.name,false,{tier:ep.next.tier})}</div>
    <div class="ep-title">${nu?"Six bosses. Hiding.":esc(ep.next.name)}</div><div class="ep-sub">Floor ${ep.next.floor}${nu?" · find their lairs on the map":` · ${esc(ep.next.tag)}`}</div>
    ${ep.next.theme?`<div class="ep-theme">Next floor: <b>${esc(ep.next.theme)}</b><span>${esc(ep.next.themeLine)}</span></div>`:""}
    <div class="quip">${esc(nu?"The bosses on the next floor have stopped standing in plain sight. Bring a map.":fill(pick("teaser",{boss:ep.next.name})))}</div>
    ${ep.boxes.length?`<div class="boxchips">${ep.boxes.map(t=>`<span class="mini-ico">${boxIconSVG(t)}</span>`).join("")}</div>`:""}</div>`});
  return sc;
}
/* Scene lengths are written for a quick read; replays run them 1.6× longer so there's time to take in each beat. */
const EP_PACE=1.6;
function playEpisode(id){
  const ep=(player.episodes||[]).find(e=>e.id===id);if(!ep)return;
  if(!ep.watched){ep.watched=true;player.watched=(player.watched||0)+1;persist();render();checkAch();}
  const calm=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scenes=epScenes(ep);
  document.querySelectorAll(".episode").forEach(n=>n.remove());
  const ov=document.createElement("div");ov.className="episode";ov.dataset.kind=ep.kind||"";ov.setAttribute("role","dialog");ov.setAttribute("aria-label",`Episode ${ep.no}: ${ep.title}`);
  ov.innerHTML=`<div class="screen"><div class="ep-top"><span><i class="rec">●</i> Replay · Episode ${ep.no}</span><span>${ep.kind==="full"?"Full episode":ep.kind==="talk"?"Talk show":"Recap"}</span></div>
    <div class="stage" aria-live="polite"></div>
    <div class="ep-bottom"><div class="segs">${scenes.map(()=>`<i><b></b></i>`).join("")}</div>
      <div class="ep-ctrl"><button class="btn ghost sm" type="button" data-ep="prev" aria-label="Previous scene">◀</button>
        ${calm?"":`<button class="btn ghost sm" type="button" data-ep="pause">Pause</button>`}
        <button class="btn ghost sm" type="button" data-ep="next" aria-label="Next scene">▶</button>
        <button class="btn sm" type="button" data-ep="close">Close</button></div></div></div>`;
  document.body.appendChild(ov);
  const stage=ov.querySelector(".stage"),segs=[...ov.querySelectorAll(".segs i")];
  let i=-1,timer=null,remaining=0,startedAt=0,paused=false;
  const close=()=>{clearTimeout(timer);document.removeEventListener("keydown",onKey);ov.classList.add("out");setTimeout(()=>ov.remove(),300);};
  const show=n=>{
    if(n>=scenes.length){close();return;}
    i=Math.max(0,n);const s=scenes[i],dur=Math.round(s.dur*EP_PACE);
    ov.style.setProperty("--d",dur+"ms");stage.innerHTML=s.html;
    segs.forEach((g,j)=>{g.className=j<i?"done":j===i?(calm?"done":"on"):"";});
    clearTimeout(timer);
    if(!calm&&!paused){remaining=dur;startedAt=Date.now();timer=setTimeout(()=>show(i+1),remaining);}
    else remaining=dur;
  };
  const togglePause=()=>{
    paused=!paused;ov.classList.toggle("paused",paused);
    const b=ov.querySelector('[data-ep="pause"]');if(b)b.textContent=paused?"Play":"Pause";
    if(paused){clearTimeout(timer);remaining-=Date.now()-startedAt;}
    else{startedAt=Date.now();timer=setTimeout(()=>show(i+1),Math.max(200,remaining));}
  };
  const onKey=e=>{
    if(e.key==="Escape"){e.preventDefault();close();}
    else if(e.key==="ArrowRight"){e.preventDefault();show(i+1);}
    else if(e.key==="ArrowLeft"){e.preventDefault();show(i-1);}
    else if(e.key===" "&&!calm){e.preventDefault();togglePause();}
  };
  document.addEventListener("keydown",onKey);
  ov.addEventListener("click",e=>{
    const b=e.target.closest("[data-ep]");
    if(b){const a=b.dataset.ep;if(a==="close")close();else if(a==="next")show(i+1);else if(a==="prev")show(i-1);else if(a==="pause")togglePause();return;}
    if(!e.target.closest(".screen"))close();
  });
  show(0);
  const c=ov.querySelector('[data-ep="next"]');if(c)c.focus();
}
function renderEpBanner(){
  const el=$("epBanner");if(!el)return;
  const ep=(player.episodes||[]).find(e=>!e.watched);
  if(!ep||ui.epLater===ep.id){el.hidden=true;el.innerHTML="";return;}
  const more=(player.episodes||[]).filter(e=>!e.watched).length-1;
  el.hidden=false;
  el.innerHTML=`<span class="ep-new">New episode</span><div class="what"><b>Episode ${ep.no}: ${esc(ep.title)}</b><span>${ep.kind==="full"?"Full episode · about 25 seconds":ep.kind==="talk"?"Talk show · about 20 seconds":"Recap · about 7 seconds"}${more>0?` · ${more} more waiting`:""}</span></div>
    <button class="btn gold sm" type="button" id="epWatch">Watch</button><button class="btn ghost sm" type="button" id="epLater">Later</button>`;
  $("epWatch").onclick=()=>playEpisode(ep.id);
  $("epLater").onclick=()=>{ui.epLater=ep.id;renderEpBanner();};
}
function renderEpisodes(){
  const el=$("episodes");const eps=player.episodes||[];
  if(!eps.length){el.innerHTML=`<div class="muted" style="font-size:14px;margin-top:8px">No episodes yet. Kill a boss and the editors will cut something together.</div>`;return;}
  el.innerHTML=`<div class="eplist">${eps.map(e=>`<div class="eprow${e.watched?"":" unseen"}"><div class="what"><b>${e.watched?"":`<i class="dot" aria-label="Not watched"></i>`}Ep. ${e.no}: ${esc(e.title)}</b>
    <span>${e.kind==="full"?"Full episode":e.kind==="talk"?"Talk show":"Recap"} · Floor ${e.floor} · ${new Date(e.at).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span></div>
    <button class="btn ${e.watched?"":"gold "}sm" type="button" data-play="${e.id}">${e.watched?"Rewatch":"Watch"}</button></div>`).join("")}</div>
    <div class="muted" style="font-size:14px;margin-top:6px">The guide keeps your last 10 episodes.</div>`;
  el.querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>playEpisode(b.dataset.play));
}

/* ---------- Loot boxes ---------- */
function giveBox(tier,from){
  const box={id:newId(),tier,from:from||"",at:Date.now()};
  player.boxes=(player.boxes||[]).concat(box);
  return box;
}
function rollBox(tier){
  if(tier==="celestial"){
    const own=new Set(player.owned||[]),bonus=Math.round(400+Math.random()*300);
    for(const r of [["magical"],["legendary","epic"],["rare"]]){const pool=ITEMS.filter(i=>r.includes(i.rar)&&!own.has(i.id)&&!i.craft);if(pool.length)return {kind:"item",id:pool[Math.floor(Math.random()*pool.length)].id,bonus};}
    return {kind:"gold",gold:2000+bonus};
  }
  const B=BOXES[tier];const odds=Object.entries(B.odds);const tot=odds.reduce((a,[,w])=>a+w,0);
  let r=Math.random()*tot,kind=odds[odds.length-1][0];
  for(const [k,w] of odds){if((r-=w)<0){kind=k;break;}}
  if(kind==="gold"){const [lo,hi]=B.gold;return {kind:"gold",gold:Math.round(lo+Math.random()*(hi-lo))};}
  if(kind==="potion")return {kind:"potion",n:tier==="silver"?2:1};
  if(kind==="cons"){const ks=Object.keys(CONSUMABLES),tot=ks.reduce((a,k)=>a+CONSUMABLES[k].w,0);let v=Math.random()*tot,id=ks[ks.length-1];for(const k of ks){if((v-=CONSUMABLES[k].w)<0){id=k;break;}}return {kind:"cons",id,n:tier==="gold"?2:1};}
  const pool=ITEMS.filter(i=>i.rar===kind&&!i.craft);
  return {kind:"item",id:pool[Math.floor(Math.random()*pool.length)].id};
}
function openBox(bid){
  const bx=(player.boxes||[]).find(b=>b.id===bid);if(!bx)return;
  const res=rollBox(bx.tier);let item=null,dupe=false;
  player.boxes=player.boxes.filter(b=>b.id!==bid);ui.goldHush=true;
  if(res.kind==="gold"){res.gold=Math.round(res.gold*(1+rcFx(player,null).boxGold));player.gold+=res.gold;pushEvent(`Opened a ${BOXES[bx.tier].n}: ${res.gold} gold`);}
  else if(res.kind==="cons"){addBag(res.id,res.n);pushEvent(`Opened a ${BOXES[bx.tier].n}: ${res.n>1?res.n+"× ":""}${CONSUMABLES[res.id].n}`);}
  else if(res.kind==="potion"){player.potions=(player.potions||0)+res.n;pushEvent(`Opened a ${BOXES[bx.tier].n}: ${res.n>1?res.n+" healing potions":"a healing potion"}`);}
  else{
    item=ITEMS.find(i=>i.id===res.id);
    if(player.owned.includes(item.id)&&player.keepDupes){dupe=true;res.kept=true;addSpare(item.id,1);pushEvent(`Opened a ${BOXES[bx.tier].n}: duplicate ${item.n}, kept`);}
    else if(player.owned.includes(item.id)){dupe=true;res.gold=Math.round(RARITY[item.rar].dupe*(1+petFx(player).dupe));player.gold+=res.gold;pushEvent(`Opened a ${BOXES[bx.tier].n}: duplicate ${item.n}, sold for ${res.gold} gold`);}
    else{player.owned=player.owned.concat(item.id);pushEvent(`Opened a ${BOXES[bx.tier].n}: ${RARITY[item.rar].n} ${item.n}`);
      if(["epic","legendary","magical"].includes(item.rar))partyPost("loot",`found a ${RARITY[item.rar].n} item: ${item.n}`);}
  }
  player.opened=(player.opened||0)+1;
  const extras=[];
  if(bx.tier==="celestial")extras.push(`A ${matDrop("star",1)} glitters at the bottom of the box.`);
  if(bx.tier==="gold"&&Math.random()<.2)extras.push(`Wedged in the corner: ${matDrop("ess",1)}.`);
  if(bx.tier==="celestial"){if(res.bonus){player.gold+=res.bonus;extras.push(`The stars also left ${res.bonus} gold.`);}player.viewers=(player.viewers||0)+250000;bump("celestial");}

  {const tc={bronze:.05,silver:.08,gold:.12,legendary:.2,celestial:.3}[bx.tier]||0;if(Math.random()<tc){const tm=tomeDrop(BOXES[bx.tier].n,bx.tier==="bronze"?{common:70,uncommon:30}:bx.tier==="silver"?{common:45,uncommon:40,rare:15}:null);if(tm)extras.push(`Tucked inside: ${tm}.`);}}
  if(petFx(player).ability==="mimic"&&Math.random()<.10){const a=activePet();giveBox("bronze",`${a.name}'s Hungry Lid`);extras.push(`${a.name} coughed up a bonus Bronze Box.`);}
  if(EGG_ODDS[bx.tier]&&Math.random()<EGG_ODDS[bx.tier]){
    const pool=Object.keys(PETS).filter(k=>PETS[k].egg&&!player.pets[k]&&!player.eggs.some(e=>e.species===k));
    if(pool.length){const k=pool[Math.floor(Math.random()*pool.length)];player.eggs=player.eggs.concat({id:newId(),species:k,at:Date.now()});extras.push("A Mystery Egg rolled out of the box!");pushEvent("Found a Mystery Egg");}
  }
  if(CELESTIAL_IN[bx.tier]&&Math.random()<CELESTIAL_IN[bx.tier]){giveBox("celestial",`Hidden inside a ${BOXES[bx.tier].n}`);extras.push("Something heavier was tucked underneath: a Celestial Box!");pushEvent("Found a Celestial Box inside a box");}
  if((bx.tier==="gold"&&Math.random()<.03)||(bx.tier==="celestial"&&Math.random()<.25)){player.deeds=(player.deeds||0)+1;extras.push("A Deed Coupon fluttered out of the box! Trade it for Personal Quarters at the Safe Room portal.");pushEvent("Found a Deed Coupon");}
  if(item&&!dupe)player.viewers=(player.viewers||0)+({common:300,uncommon:800,rare:2500,epic:8000,legendary:40000,magical:100000}[item.rar]||0);
  persist();render();
  const quip=bx.tier==="celestial"?pick("celestial"):dupe?pick("dupeask",{gold:res.kept?dupeValue(item):res.gold}):item?pick(item.rar==="legendary"||item.rar==="epic"||item.rar==="magical"?"legendary":"item"):pick(res.kind==="gold"?"gold":res.kind==="cons"?"cons":"potion");
  showBoxOpen(bx.tier,res,item,dupe,quip,extras); // extras are drawn on the reveal, not a popup
  if(bx.tier==="celestial")checkAch(["celestial"].concat(item&&!dupe&&item.rar==="magical"?["magical"]:[]));
  else if(item&&!dupe&&(item.rar==="legendary"||item.rar==="epic"))checkAch(["legendary"]);else if(item&&!dupe&&item.rar==="magical")checkAch(["magical"]);else checkAch();
}
function buyBox(tier){
  const B=BOXES[tier];if(!B.price||player.gold<priceOf(B.price))return;
  player.gold-=priceOf(B.price);const box=giveBox(tier,"Safe room shop");bump("boxBought");
  pushEvent(`Bought a ${B.n}`);
  persist();render();
  toast(`${B.n} added to your loot boxes.`,"",()=>goBoxes(),"To the Safe Room");
  checkAch();
}
const BOX_GLOW={bronze:"rgba(214,140,74,.6)",silver:"rgba(210,220,240,.55)",gold:"rgba(212,173,85,.65)",legendary:"rgba(230,240,255,.7)",celestial:"rgba(150,120,255,.9)"};
const RAR_GLOW={common:"#f4f2f8",uncommon:"#6f9dff",rare:"#ffe14d",epic:"#b45cff",legendary:"#ff9a3c",magical:"#e8b84a"};
/* ---------- Loot boxes: the card draw (v3.29.0) ----------
   Each tier is a vessel drawn in the engraved style of the boss cards (ink outline, hatching, a highlight rule),
   closed with a wax seal. Opening: the seal cracks, the vessel sinks away, one card rises face down with its
   rarity showing at the edge (bone, blue, gold, violet, amber; a moving foil for Epic and up), then turns over.
   boxArtSVG is also the small icon in the box list (boxIconSVG). */
const BOX_ART={
  bronze:   {n:"Wax-sealed pack",b:"#d9c7a0",d:"#a98f62",l:"#f1e6c9",wax:"#9a3b22",waxd:"#5e1e10",rim:"#c58b4e"},
  silver:   {n:"Silver deck box",b:"#9ba4ae",d:"#5f6873",l:"#e3e8ee",wax:"#6e1626",waxd:"#3d0b14",rim:"#dfe6ee"},
  gold:     {n:"Gilded reliquary",b:"#d4ad55",d:"#8a6a24",l:"#f3dc95",wax:"#8e1d2e",waxd:"#4a0d17",rim:"#f3dc95"},
  legendary:{n:"Black lacquer case",b:"#1f1b17",d:"#0c0a08",l:"#4a433b",wax:"#d9dee4",waxd:"#7d8590",rim:"#dfe5ea"},
  celestial:{n:"Box of stars",b:"#25204a",d:"#120f2a",l:"#4d4690",wax:"#7b5bd6",waxd:"#3a2780",rim:"#e8d9a0"}};
const RAR_EDGE={common:"#d9cfb8",uncommon:"#7fa6e0",rare:"#e8c95a",epic:"#b48ae0",legendary:"#e8954a",magical:"#f0d27a"};
function boxArtSVG(tier,ico){
  const A=BOX_ART[tier]||BOX_ART.bronze,K="#120e08",u="bx"+(++avUid);
  const P=(d,f,x)=>`<path d="${d}" fill="${f}" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"${x||""}/>`;
  const hatch=`<pattern id="${u}h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V5" stroke="${K}" stroke-width="1.1" opacity=".55"/></pattern>`;
  const H=d=>`<path d="${d}" fill="url(#${u}h)"/>`;
  // a wax seal with a scalloped rim and a stamped eight-point star
  const seal=(cx,cy,r)=>{let rim="";for(let i=0;i<16;i++){const a=i/16*Math.PI*2,rr=r*(i%2?.9:1.04);rim+=(i?"L":"M")+(cx+Math.cos(a)*rr).toFixed(1)+" "+(cy+Math.sin(a)*rr).toFixed(1);}
    let st="";for(let i=0;i<16;i++){const a=i/16*Math.PI*2-Math.PI/2,rr=i%2?r*.22:r*.55;st+=(i?"L":"M")+(cx+Math.cos(a)*rr).toFixed(1)+" "+(cy+Math.sin(a)*rr).toFixed(1);}
    return `<g class="tb-seal"><path d="${rim}Z" fill="${A.wax}" stroke="${K}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r*.7}" fill="none" stroke="${A.waxd}" stroke-width="1.6"/><path d="${st}Z" fill="${A.waxd}"/><path d="M${cx-r*.5} ${cy-r*.55}q${r*.3} -${r*.25} ${r*.7} -${r*.1}" stroke="#fff" stroke-width="1.4" fill="none" opacity=".45"/></g>`;};
  let body="";
  if(tier==="bronze"){
    body=P("M52 52 L148 52 L148 170 Q148 174 144 174 L56 174 Q52 174 52 170 Z",A.b)+H("M52 52 L72 52 L72 174 L56 174 Q52 174 52 170 Z")
      +P("M52 52 L100 92 L148 52 Z",A.l)+`<path d="M52 52 L100 92 L148 52" fill="none" stroke="${K}" stroke-width="2.4"/>`
      +`<path d="M100 52 V174 M52 128 H148" stroke="${A.rim}" stroke-width="3.2"/><path d="M100 52 V174 M52 128 H148" stroke="${K}" stroke-width=".8" stroke-dasharray="3 3" opacity=".7"/>`
      +`<path d="M60 160 H92 M60 152 H84" stroke="${A.d}" stroke-width="1.4"/>`+seal(100,108,19);
  }else if(tier==="silver"){
    body=P("M58 40 L142 40 L142 174 L58 174 Z",A.b)+P("M142 40 L152 48 L152 180 L142 174 Z",A.d)+P("M58 174 L142 174 L152 180 L68 180 Z",A.d)
      +H("M58 40 L74 40 L74 174 L58 174 Z")+P("M68 54 L132 54 L132 160 L68 160 Z","none",' stroke-width="1.4"')
      +`<path d="M100 84 a20 20 0 1 0 14 34 a16 16 0 1 1 -14 -34 Z" fill="${A.d}" stroke="${K}" stroke-width="1.6"/>`
      +["M58 40 l16 0 l-16 16 Z","M142 40 l-16 0 l16 16 Z","M58 174 l16 0 l-16 -16 Z","M142 174 l-16 0 l16 -16 Z"].map(d=>P(d,A.l)).join("")
      +P("M88 32 L112 32 L112 50 L88 50 Z",A.l)+seal(100,46,14);
  }else if(tier==="gold"||tier==="celestial"){
    const cel=tier==="celestial";
    body=P("M40 104 L160 104 L160 166 L40 166 Z",A.b)+P("M40 104 Q40 56 100 52 Q160 56 160 104 Z",A.l)
      +H("M40 104 L60 104 L60 166 L40 166 Z")+H("M40 104 Q40 60 70 54 L70 104 Z")
      +`<path d="M40 104 H160 M40 112 H160" stroke="${K}" stroke-width="2"/><path d="M100 52 V104" stroke="${K}" stroke-width="1.6"/>`
      +P("M36 166 L164 166 L164 176 L36 176 Z",A.d)+P("M44 176 L56 176 L56 184 L44 184 Z",A.d)+P("M144 176 L156 176 L156 184 L144 184 Z",A.d)
      +(cel?[[62,124],[78,150],[124,128],[140,150],[70,80],[130,76],[100,66]].map(([x,y],i)=>`<circle class="cr-tw" style="animation-delay:-${i*.3}s" cx="${x}" cy="${y}" r="${i%3?1.6:2.4}" fill="#f6f0d8"/>`).join("")
          +`<path d="M62 124 L78 150 M124 128 L140 150 M70 80 L100 66 L130 76" stroke="${A.rim}" stroke-width=".9" opacity=".7"/>`
        :`<circle cx="62" cy="138" r="6" fill="#8e1d2e" stroke="${K}" stroke-width="1.6"/><circle cx="138" cy="138" r="6" fill="#2f5d7a" stroke="${K}" stroke-width="1.6"/>`
          +`<path d="M100 66 l4 10 l10 0 l-8 6 l3 10 l-9 -6 l-9 6 l3 -10 l-8 -6 l10 0 Z" fill="${A.d}" stroke="${K}" stroke-width="1.2"/>`)
      +seal(100,128,17);
  }else{ // legendary: black lacquer case with platinum inlay and the moon's phases
    body=P("M28 74 L172 74 L172 160 L28 160 Z",A.b)+P("M28 160 L172 160 L166 170 L34 170 Z",A.d)
      +`<path d="M36 82 H164 V152 H36 Z" fill="none" stroke="${A.rim}" stroke-width="1.6"/><path d="M42 88 H158 V146 H42 Z" fill="none" stroke="${A.rim}" stroke-width=".8" opacity=".6"/>`
      +[52,74,126,148].map((x,i)=>`<circle cx="${x}" cy="102" r="6" fill="${i===0||i===3?"none":A.rim}" stroke="${A.rim}" stroke-width="1.2"/>${i===1?`<circle cx="${x+3}" cy="102" r="5" fill="${A.b}"/>`:i===2?`<circle cx="${x-3}" cy="102" r="5" fill="${A.b}"/>`:""}`).join("")
      +`<path d="M44 78 H156" stroke="#fff" stroke-width="1" opacity=".25"/>`+seal(100,118,18);
  }
  return `<svg class="tbox${ico?" tbox-ico":""}" viewBox="${ico?"20 24 160 166":"0 0 200 200"}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>${hatch}</defs>
${ico?"":`<ellipse cx="100" cy="188" rx="70" ry="8" fill="#000" opacity=".5"/>`}<g class="tb-body">${body}</g></svg>`;
}
function boxIconSVG(tier){return boxArtSVG(tier,true);}
/* The back of a drawn card: a dark field, a double frame in the box's metal, a sun with an open eye. */
function cardBackSVG(tier){
  const A=BOX_ART[tier]||BOX_ART.bronze,G=tier==="bronze"?"#c58b4e":tier==="silver"?"#dfe6ee":tier==="legendary"?"#dfe5ea":"#d4ad55",K="#120e08";
  let rays="";for(let i=0;i<16;i++){const a=i/16*Math.PI*2,r1=22,r2=i%2?32:40;rays+=`<path d="M${(60+Math.cos(a)*r1).toFixed(1)} ${(95+Math.sin(a)*r1).toFixed(1)} L${(60+Math.cos(a)*r2).toFixed(1)} ${(95+Math.sin(a)*r2).toFixed(1)}" stroke="${G}" stroke-width="${i%2?1:1.8}"/>`;}
  const corner=(x,y)=>`<path d="M${x} ${y-5} L${x+1.5} ${y-1.5} L${x+5} ${y} L${x+1.5} ${y+1.5} L${x} ${y+5} L${x-1.5} ${y+1.5} L${x-5} ${y} L${x-1.5} ${y-1.5} Z" fill="${G}"/>`;
  return `<svg viewBox="0 0 120 190" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect x="0" y="0" width="120" height="190" rx="8" fill="${tier==="celestial"?"#17142e":"#17130f"}"/>
<rect x="6" y="6" width="108" height="178" rx="5" fill="none" stroke="${G}" stroke-width="1.6"/><rect x="11" y="11" width="98" height="168" rx="3" fill="none" stroke="${G}" stroke-width=".7" opacity=".7"/>
${corner(20,20)}${corner(100,20)}${corner(20,170)}${corner(100,170)}${rays}<circle cx="60" cy="95" r="20" fill="none" stroke="${G}" stroke-width="1.6"/>
<path d="M44 95 Q60 82 76 95 Q60 108 44 95 Z" fill="${K}" stroke="${G}" stroke-width="1.4"/><circle cx="60" cy="95" r="5" fill="${G}"/><circle cx="60" cy="95" r="2" fill="${K}"/>
<path d="M60 40 V50 M60 140 V150" stroke="${G}" stroke-width="1"/><circle cx="60" cy="36" r="2" fill="${A.wax}"/><circle cx="60" cy="154" r="2" fill="${A.wax}"/></svg>`;
}
function showBoxOpen(tier,res,item,dupe,quip,extras){
  const calm=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".victory").forEach(n=>n.remove());
  const rar=item?item.rar:null,edge=rar?RAR_EDGE[rar]:"#d4ad55",foil=rar==="epic"||rar==="legendary"||rar==="magical";
  coreSnd.box();ui.goldHush=false;ui.lastGold=player.gold||0;
  const icon=item?lootIconSVG(item.id):res.kind==="gold"?lootIconSVG("gold"):res.kind==="cons"?lootIconSVG(res.id):lootIconSVG("potion");
  const name=item?item.n:res.kind==="gold"?`${res.gold} gold`:res.kind==="cons"?`${res.n>1?res.n+"× ":""}${CONSUMABLES[res.id].n}`:res.n>1?`${res.n} healing potions`:"Healing potion";
  const dv=item&&dupe?(res.kept?dupeValue(item):res.gold):0;
  const sub=item?(dupe?`You already own one${spareN(item.id)-(res.kept?1:0)>0?` (plus ${spareN(item.id)-(res.kept?1:0)} spare${spareN(item.id)-(res.kept?1:0)===1?"":"s"})`:""}.`:item.d):res.kind==="gold"?"Added to your purse":res.kind==="cons"?CONSUMABLES[res.id].d+". It's in your bag.":`Restores ${POTION.heal} HP each`;
  const kind=rar?RARITY[rar].n:res.kind==="gold"?"Gold":res.kind==="cons"?"Supplies":"Potion";
  const X=(extras||[]).map(x=>`<div class="db-x">${esc(x)}</div>`).join("");
  const ov=document.createElement("div");ov.className="victory boxdraw"+(tier==="celestial"?" celestialopen":tier==="legendary"?" platinumopen":"");
  ov.innerHTML=`<div class="vcard" role="status" aria-live="assertive">
      <div class="label vkicker">Opening a ${esc(BOXES[tier].n)}</div>
      <div class="drawstage${foil?" foil":""}${calm?" s1 s2 s3":""}" style="--edge:${edge}">
        <div class="db-box">${boxArtSVG(tier)}</div>
        <div class="db-card"><div class="db-inner">
          <div class="db-back">${cardBackSVG(tier)}</div>
          <div class="db-face${dupe?" dupe":""}"><div class="db-rar">${esc(kind)}${dupe?" · duplicate":""}</div><div class="ico">${icon}</div><div class="db-name">${esc(name)}</div>${dupe&&!res.kept?`<div class="db-burn">Burned for ${dv} gold</div>`:""}</div>
        </div></div>
      </div>
      <div class="reveal${calm?" show":""}" style="color:${edge}">
        ${rar?`<div class="rar rar-${rar}">${RARITY[rar].n}${dupe?" · duplicate":""}</div>`:""}
        <div class="rname">${esc(name)}</div>
        <div class="muted" style="font-size:14px">${esc(sub)}</div>
        ${X?`<div class="db-xs">${X}</div>`:""}
        <div class="quip">${esc(quip)}</div>
        <div class="acts">${item&&!dupe?`<button class="btn gold" type="button" data-equipnow>Equip</button><button class="btn" type="button" data-closebox>Nice</button>`
          :item&&dupe?`<button class="btn gold" type="button" data-dupesell>Sell · ${dv}g</button><button class="btn" type="button" data-dupekeep>Keep</button>${craftAccess()&&SALVAGE[item.rar]?`<button class="btn" type="button" data-dupesalv>Salvage</button>`:""}`:`<button class="btn" type="button" data-closebox>Nice</button>`}</div>
      </div>
      <div class="vskip">${calm?"":"Tap to turn the card"}</div>
    </div>`;
  document.body.appendChild(ov);
  const st=ov.querySelector(".drawstage"),rv=ov.querySelector(".reveal");
  let shown=calm,timers=[];
  const at=(ms,f)=>timers.push(setTimeout(f,ms));
  // The seal cracks, the vessel sinks, the card rises face down showing its edge, then turns over.
  const reveal=()=>{if(shown)return;shown=true;timers.forEach(clearTimeout);timers=[];
    const fast=!st.classList.contains("s2");st.classList.add("s1","s2");
    at(fast?260:0,()=>{st.classList.add("s3");try{tarotSnd.flip();}catch(e){}});
    at(fast?760:500,()=>{if(tier==="legendary"||tier==="celestial")confetti(tier);coreSnd.reveal(rar||(res.kind==="gold"?"common":"none"));if(res.gold)setTimeout(coreSnd.gold,350);
      rv.classList.add("show");ov.querySelector(".vskip").textContent="";const b=ov.querySelector("[data-equipnow]")||ov.querySelector("[data-dupesell]")||ov.querySelector("[data-closebox]");if(b)b.focus();});};
  const close=()=>{timers.forEach(clearTimeout);document.removeEventListener("keydown",onKey);ov.classList.add("out");setTimeout(()=>ov.remove(),300);};
  const onKey=e=>{if(e.key==="Escape"){e.preventDefault();shown?close():reveal();}};
  document.addEventListener("keydown",onKey);
  ov.addEventListener("click",e=>{
    if(e.target.closest("[data-equipnow]")){equip(item.slot,item.id);toast(`Equipped ${item.n}.`);close();return;}
    if(e.target.closest("[data-closebox]")){close();return;}
    if(e.target.closest("[data-dupesalv]")){if(!res.kept&&player.gold>=dv){player.gold-=dv;addSpare(item.id,1);res.kept=true;}if(spareN(item.id)>0)salvage(item.id,true);
      persist();render();toast(`Salvaged the spare ${esc(item.n)}: ${matTxt(SALVAGE[item.rar])}.`);close();return;}
    const ds=e.target.closest("[data-dupesell]"),dk=e.target.closest("[data-dupekeep]");
    if(ds||dk){
      if(ds&&res.kept&&spareN(item.id)>0){addSpare(item.id,-1);player.gold+=dv;res.kept=false;pushEvent(`Sold the duplicate ${item.n} for ${dv} gold`);SFX.play("coin");}
      else if(dk&&!res.kept&&player.gold>=dv){player.gold-=dv;addSpare(item.id,1);res.kept=true;pushEvent(`Kept the duplicate ${item.n}`);}
      persist();render();
      toast(ds?`Sold the spare ${item.n} for ${dv} gold.`:`Kept the spare ${item.n}. You have ${1+spareN(item.id)} now.`);close();return;}
    if(!shown)reveal();else if(!e.target.closest(".vcard"))close();
  });
  if(!calm){at(950,()=>{st.classList.add("s1");try{tarotSnd.seal();}catch(e){}});at(1300,()=>st.classList.add("s2"));at(2050,reveal);}
  else{coreSnd.reveal(rar||"common");if(res.gold)setTimeout(coreSnd.gold,350);const b=ov.querySelector("[data-equipnow]")||ov.querySelector("[data-closebox]");if(b)b.focus();}
}

/* Confetti: a burst out of the crate plus a shower from the top of the screen. */
function confetti(tier){
  if(typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const cols=tier==="celestial"?["#e8d9a0","#ffffff","#ab8fd6","#8fb8c8","#d4ad55","#f6f0d8"]:["#d4ad55","#f3dc95","#ece2cc","#b8223a","#8a6a24","#fff6d8"]; // gold leaf and bone, not party confetti
  const box=document.createElement("div");box.className="confetti";box.setAttribute("aria-hidden","true");
  const vw=window.innerWidth||400,vh=window.innerHeight||800;let h="";
  for(let i=0;i<70;i++){const a=Math.random()*Math.PI*2,d=120+Math.random()*Math.min(vw,vh)*.55,dx=Math.cos(a)*d,dy=Math.sin(a)*d-80;
    h+=`<i class="cf burst ${i%3?"":"rnd"}" style="--c:${cols[i%cols.length]};--dx:${dx.toFixed(0)}px;--dy:${dy.toFixed(0)}px;--r:${(Math.random()*720-360).toFixed(0)}deg;animation-delay:${(Math.random()*.12).toFixed(2)}s"></i>`;}
  for(let i=0;i<130;i++){const x=Math.random()*100,dur=2.4+Math.random()*1.8,del=.15+Math.random()*1.1,sw=(Math.random()*80-40).toFixed(0);
    h+=`<i class="cf fall ${i%4?"":"rnd"}${tier==="celestial"&&i%5===0?" star":""}" style="--c:${cols[i%cols.length]};left:${x.toFixed(1)}%;--sw:${sw}px;--r:${(Math.random()*900-450).toFixed(0)}deg;--vh:${vh+40}px;animation-duration:${dur.toFixed(2)}s;animation-delay:${del.toFixed(2)}s"></i>`;}
  box.innerHTML=h;document.body.appendChild(box);setTimeout(()=>box.remove(),4800);
}
/* ---------- Achievements and viewers ---------- */
function checkAch(evs){ evs=evs||[];if(!player||!player.ach)return;const got=[];
  for(let pass=0;pass<3;pass++){ for(const a of ACH){ if(player.ach[a.id])continue;
    let ok=false;try{ok=(a.test&&a.test(player))||(a.ev&&evs.includes(a.ev));}catch(e){ok=false;}
    if(ok){ player.ach[a.id]=Date.now();got.push(a);
      if(a.box)giveBox(a.box,`Achievement: ${a.n}`); if(a.gold)player.gold=(player.gold||0)+a.gold;
      player.viewers=(player.viewers||0)+(a.box?2000:500); pushEvent(`Achievement unlocked: ${a.n}`);}}}
  if(!got.length)return; persist();{const h=ui.goldHush;ui.goldHush=true;render();ui.goldHush=h;ui.lastGold=player.gold||0;}
  const rew=a=>a.box?`<span class="rew">+ ${esc(BOXES[a.box].n)}</span>`:a.gold?`<span class="rew">+ ${a.gold} gold</span>`:"";
  if(got.length>=3){
    // A flood of unlocks becomes one toast; the System is "handing these out like candy" on purpose, but nobody wants 12 popups.
    const g=got.reduce((n,a)=>n+(a.gold||0),0),bx=got.filter(a=>a.box).length;
    const spam=["The System is handing these out like candy.","Achievement spam detected. The System does not care.","Your notification tray just filed a complaint.","Congratulations. Congratulations. Congratulations."][got.length%4];
    beat(()=>{achToast(`<span class="big">${got.length} achievements unlocked</span><span class="line">${esc(spam)}</span><ul class="achlist">${got.slice(0,6).map(a=>`<li>${a.sec?"🔒 ":""}${esc(a.n)}</li>`).join("")}${got.length>6?`<li class="more">+${got.length-6} more on your Hero tab</li>`:""}</ul>${g||bx?`<span class="rew">+ ${[g?g+" gold":"",bx?bx+" loot box"+(bx>1?"es":""):""].filter(Boolean).join(", ")}</span>`:""}`,got.map(a=>a.id));},1500);
    return;}
  got.forEach(a=>beat(()=>{achToast(`<span class="big">${a.sec?"Secret achievement":"Achievement unlocked"}</span><b>${esc(a.n)}</b><span class="line">${esc(a.line)}</span>${rew(a)}`,[a.id]);},1400));
}

function fmtViewers(n){n=Math.max(0,Math.round(n||0));return n>=1e6?(n/1e6).toFixed(n>=1e7?0:1).replace(/\.0$/,"")+"M":n>=1e3?(n/1e3).toFixed(n>=1e4?0:1).replace(/\.0$/,"")+"K":String(n);}
function levelUp(before,after,quiet){
  partyPost("level",`reached Level ${after}: ${titleFor(after)}`);
  if(!quiet)setTimeout(()=>SFX.play("level"),350);
  for(let L=before+1;L<=after;L++)giveBox(L%5===0?"silver":"bronze",`Level ${L}`);
  player.viewers=(player.viewers||0)+5000*(after-before);
  say("level",{L:after});
}

/* ---------- Announcer and ticker ---------- */
function fill(t,v){v=Object.assign({name:player.name,open:tasks.filter(x=>!x.done).length},v||{});const out=t.replace(/\{(\w+)\}/g,(m,k)=>v[k]!=null?v[k]:m);voNote(out,t);return out;}
/* Random quip that doesn't repeat any of the last few for its kind. */
const recentQuips={};
function pickFresh(kind,a){const rec=recentQuips[kind]=recentQuips[kind]||[];const keep=Math.min(Math.max(0,a.length-1),12);
  let pool=a.filter(x=>!rec.includes(x));if(!pool.length)pool=a;const line=pool[Math.floor(Math.random()*pool.length)];
  rec.push(line);while(rec.length>keep)rec.shift();return line;}
function pick(kind,v){const a=QUIPS[kind]||[""];return fill(pickFresh(kind,a),v);}
const SAY_PRI={boss:5,level:4,complete:1,late:1};
function say(kind,v){ui.sayPri=SAY_PRI[kind]||2;const r=sayText(pick(kind,v));ui.sayPri=null;return r;}
/* The System's commentary when a quest goes on the board: a big general pool, plus lines that react to the
   quest itself (its size, title, deadline, repeats), the hour, and how crowded the board is. Never repeats recently. */
const ADD_QUIPS={
  any:["New quest logged. The System has added it to the list of things you'll think about in the shower.",
    "Quest accepted. Your future self has been notified and is already annoyed.",
    "Another one for the board. The board is starting to look like a crime scene.",
    "Noted. Filed. Mildly judged.",
    "A new quest! The audience leans forward. The audience leans back. The audience checks its phone.",
    "Quest added. Statistically, you will do this. Eventually. Probably.",
    "Congratulations on writing a sentence. The hard part is the rest of it.",
    "The dungeon has received your quest and is laughing in a supportive way.",
    "Quest registered. Our lawyers remind you that adding is not doing.",
    "Fresh quest, still warm. Do it before it goes stale like the others.",
    "You've added a quest. Sponsors are cautiously reallocating their ad budget.",
    "Ah, ambition. We've seen this episode. Let's see how it ends.",
    "New objective acquired. Motivation sold separately.",
    "The quest board groans under the weight of your intentions.",
    "Quest added. Somewhere, a goblin just made a bet against you.",
    "Bold move, writing it down where everyone can see.",
    "Logged. The System has rated this quest's difficulty as: you.",
    "Your to-do list grows stronger. It feeds on hesitation.",
    "One more quest. The crowd chants your name. Mispronounced, but still.",
    "Added. The producers have started a countdown. Nobody told them to stop.",
    "Quest accepted. Please keep your hands and your procrastination inside the dungeon at all times.",
    "Excellent planning. Execution is a premium feature.",
    "Filed just above the quest you've been ignoring since Tuesday.",
    "New quest! The viewers at home are already clipping your inevitable struggle.",
    "Quest received. Processing. Judging. Done.",
    "That's going on the board. The board says hi. The board says finally.",
    "The loot goblins have opened a betting pool on when you'll finish this.",
    "A quest has entered the arena. It looks nervous. So do you.",
    "Written down, which means it's real now. Sorry.",
    "The System appreciates your optimism. The System has seen your history.",
    "Quest added. Our analysts give it a fighting chance. Our analysts are paid to be nice.",
    "Another task for the pile. The pile thanks you for your continued support."],
  title:["\"{title}\". Gripping. Truly the stuff of legend.",
    "\"{title}\" has been added. The bards are already struggling to rhyme it.",
    "\"{title}\"? The dungeon has seen worse. Not much worse, but worse.",
    "\"{title}\". Our writers couldn't have come up with that. They tried.",
    "Breaking: {name} vows to \"{title}\". Experts are cautiously unimpressed.",
    "\"{title}\" is on the board. It's staring at you. Stare back. Then do it."],
  1:["A Trash mob quest. Even the rats think this one's easy.","Tiny quest added. Do it now and pretend it was hard.","This one barely counts. We're counting it anyway."],
  2:["A Grunt quest. Honest work. Mild glory.","A small-to-medium quest. The kind that sneaks up and eats your afternoon."],
  3:["An Elite quest. Now we're talking. Well, you're talking. We're watching.","Elite quest logged. Stretch first. Hydrate. Pretend you're ready."],
  4:["A Mini-boss! The orchestra has been told to warm up.","Mini-boss quest added. Bring snacks. Bring backup. Bring a will."],
  5:["A Raid boss quest. The audience gasps. One fainted. We're fine.","Raid boss logged. Sponsors are drafting a victory ad and a memorial ad, just in case."],
  today:["Due today? Oh, we love a deadline. Nothing sells like panic.","Due today. The clock just started ticking louder. That's not us. That's you."],
  rec:["A repeating quest. Congratulations, you've invented a chore.","This one comes back. Like a sequel nobody asked for.","Recurring quest added. See you again soon. And again. And again."],
  night:["Adding quests at this hour? The night shift salutes you.","Planning at midnight. A bold strategy. It rarely works. We love it."],
  crowded:["{open} open quests. At this point the board is a lifestyle.","Quest number {open}. The board is applying for its own zip code."],
  busy:["That's {adds} quests added today. Adding them is not the same as doing them. We checked."]};
function addQuip(t){
  const h=new Date().getHours(),open=tasks.filter(x=>!x.done).length,adds=player.adds&&player.adds.d===today()?player.adds.n:1;
  const pool=[...ADD_QUIPS.any];const twice=a=>{pool.push(...a,...a);};
  const title=String(t.title||"").trim();
  if(title&&title.length<=50&&!/^Example:/.test(title))pool.push(...ADD_QUIPS.title);
  if(ADD_QUIPS[t.effort])twice(ADD_QUIPS[t.effort]);
  if(t.due===today())twice(ADD_QUIPS.today);
  if(t.rec)twice(ADD_QUIPS.rec);
  if(h>=22||h<5)twice(ADD_QUIPS.night);
  if(open>=15)twice(ADD_QUIPS.crowded);
  if(adds>=5)twice(ADD_QUIPS.busy);
  return fill(pickFresh("add",pool),{title,open,adds});
}
function sayText(line){
  if(ui.voCap)ui.voCap.push({line,pri:ui.sayPri||2});else setTimeout(()=>announce(line),250);
  ui.news=[line].concat(ui.news||[]).slice(0,5);
  tickerWake();
  const tag=$("tkTag");if(tag){tag.textContent="Breaking";tag.classList.remove("breaking");void tag.offsetWidth;tag.classList.add("breaking");setTimeout(()=>{tag.textContent="Crawler news";},4000);}
  renderTicker();
  return line;
}
/* Phones (v3.30.0): the ticker rests out of sight and rises for a while when there's a new headline. */
/* Wide screens (v3.30.0): a card table. Your side tabs (character card first) on the left, the quest board in the
   middle, and the boss card, mob and rival alerts and the floor map on the right like a placemat. The panels are
   moved, not copied, so their ids and listeners stay the same; they go back when the window narrows. */
function tableLayout(){
  const main=document.querySelector(".wrap>.col.main");if(!main)return;const wrap=main.parentNode;
  const wide=(ui.vw||innerWidth)>=1440;let deck=$("deckCol");
  if(wide&&!deck){deck=document.createElement("aside");deck.id="deckCol";deck.className="col deck";deck.setAttribute("aria-label","Boss and map");wrap.appendChild(deck);}
  const map=main.querySelector(".mappanel")||(deck&&deck.querySelector(".mappanel")),add=main.querySelector(".addpanel")||document.querySelector(".addpanel"),board=$("board");
  const parts=[$("bossPanel"),$("mobAlert"),$("rivalAlert"),map].filter(Boolean);
  if(wide){parts.forEach(n=>{if(n.parentNode!==deck)deck.appendChild(n);});}
  else if(deck){[$("bossPanel"),$("mobAlert"),$("rivalAlert")].filter(Boolean).forEach(n=>main.insertBefore(n,add));if(map&&board)board.after(map);deck.remove();}
  document.body.classList.toggle("wide",wide);
}
addEventListener("resize",()=>{clearTimeout(ui.tlT);ui.tlT=setTimeout(()=>{ui.vw=innerWidth;tableLayout();},150);});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",tableLayout);else setTimeout(tableLayout,0);
function tickerWake(ms){if(performance.now()<12000)return; // not while the app is opening
  document.body.classList.add("tk-up");clearTimeout(ui.tkT);ui.tkT=setTimeout(()=>document.body.classList.remove("tk-up"),ms||15000);}
function renderTicker(){
  const run=$("tickerRun");if(!run)return;
  const lines=(ui.news||[]).slice();
  if(playerExists)try{lines.push(...showTicker());}catch(e){}
  if(playerExists&&player.boss){
    const b=player.boss,hp=bossHp(b);
    lines.push(lairMode(b)&&!b.defeated?(hunting(b)?`Floor ${b.floor}: ${player.name} is exploring with ${b.charge||0} Charge saved up. ${b.lairs.filter(l=>l.dead).length} boss${b.lairs.filter(l=>l.dead).length===1?"":"es"} slain so far. How many are left? Nobody's saying.`:`Floor ${b.floor}: ${player.name} is in ${b.name}'s lair. It's at ${hp} of ${b.maxHp} HP.`)
      :b.defeated?`Floor ${b.floor}: all ${lairMode(b)?b.lairs.length:"six"} bosses down. Floor ${b.floor+1} opens ${fmtDue(addDays(b.week,7))}.`
      :hunting(b)?`Floor ${b.floor}: the ${TIERS[b.tier].n} (${b.tier+1} of 6) is hiding somewhere on the map. ${player.name} has ${b.charge||0} Charge saved up for the ambush.`
      :`Floor ${b.floor}: ${b.name}, the ${TIERS[b.tier].n} (${b.tier+1} of 6), at ${hp} of ${b.maxHp} HP. The stairwell closes at ${DAY_END_TXT} after ${fmtDue(addDays(b.week,6))}.`);
  }
  if(playerExists&&(player.mobs||[]).length){const mb=player.mobs[0];lines.push(`${mb.a} ${mb.n} is chasing ${player.name} through Floor ${floorOf()}. Viewers are taking bets on how long it lasts.`);}
  const od=tasks.filter(t=>isLate(t,today())).length;
  if(od)lines.push(`${od} overdue quest${od===1?" is":"s are"} rotting on the board. The audience can smell ${od===1?"it":"them"}.`);
  const st=player.lastDoneDate===today()||player.lastDoneDate===addDays(today(),-1)?player.streak:0;
  lines.push(st>=2?`${player.name} is on a ${st}-day streak. Viewers are cautiously optimistic.`:`${player.name} has no streak going. Analysts are calling it "a choice."`);
  if(rcUnlocked()&&!rcDone())lines.push(`The Floor 3 selection booth is open and ${player.name} still hasn't decided what they are. Chat is taking bets.`);
  else if(rcDone())lines.push(`${player.name}, ${raceOf().n} ${classOf().n}, continues the crawl.`);
  document.body.classList.toggle("finalday-on",!!(playerExists&&player.boss&&finalDay(player.boss)));
  if(player.boss&&finalDay(player.boss)){
    const left=stairwellEnd(player.boss)-Date.now(),bn=bossLabel(player.boss,"an unseen boss").replace(/^a/,"A");
    const loud=left<36e5?`THE STAIRWELL CLOSES IN ${fmtLeft(left).toUpperCase()}. ${bn.toUpperCase()} IS STILL STANDING. THIS IS NOT A DRILL.`
      :left<6*36e5?`Under ${Math.ceil(left/36e5)} hours until the stairwell closes! ${bn} is still standing! Somebody do something!`
      :`Final day on Floor ${player.boss.floor}. The stairwell closes at ${DAY_END_TXT} ${bn} is still standing.`;
    lines.unshift(loud);lines.push(loud);
  }
  if(straggling())lines.push(`${player.name} got caught on the stairs last floor and is still limping: −10% XP through ${fmtDue(player.straggler.until)}.`);
  if(shelteredToday())lines.unshift(`${player.name} is sheltering in the safe room today. The cameras can't follow. Viewers are refreshing the stream in disbelief.`);
  const tth=themeOf();
  if(tth&&tth.id!=="lobby"&&player.boss&&!player.boss.defeated)lines.push(`This floor: ${tth.n}. ${tth.boon}. ${tth.bane}.`);
  const sd=standings();
  if(sd)lines.push(sd.rank===1?`Rankings: ${player.name} sits at #1 of ${sd.of}. Pressure's on.`:`Rankings: ${player.name} is #${sd.rank} of ${sd.of}, chasing ${sd.list[sd.rank-2].n}.`);
  if(sd&&sd.dead.length)lines.push(`Breaking: ${sd.dead[sd.dead.length-1].n} ${sd.dead[sd.dead.length-1].cause}. Thoughts and prayers. Mostly thoughts.`);
  if((player.offers||[]).length)lines.push(`${player.offers[0].brand} is waiting on an answer in the safe room. "${player.offers[0].pitch}"`);
  const ne=(player.episodes||[]).find(e=>!e.watched);
  if(ne)lines.push(`New episode available: Episode ${ne.no}, "${ne.title}." Find it at the top of the board.`);
  const ap=activePet();
  if(ap)lines.push(petSulking()?`${ap.name} the ${PETS[ap.key].n} is sulking. Finish a quest before it files a complaint.`:`${ap.name} the ${PETS[ap.key].n} is at bond level ${bondLevel(ap.bond)}. It still doesn't respect you.`);
  const nb=(player.boxes||[]).length;
  if(nb)lines.push(`${nb} unopened loot box${nb===1?"":"es"} just sitting there. Open ${nb===1?"it":"them"}, coward.`);
  // Rivals, gear and crew
  if(player.rival){const rv=player.rival;lines.push(rv.psy?`${rv.n} is hunting ${player.name} and won't stop. Producers have stopped pretending this is fine.`:`${rv.n}, the ${rv.c}, is after ${player.name}'s loot. Chat is split ${40+Math.floor(rv.hp/rv.max*40)}/${60-Math.floor(rv.hp/rv.max*40)} on who walks away.`);}
  {const q=(player.rvq||[])[0];if(q){const it=q.item&&itemOf(q.item);lines.push(it?`${q.n} is still out there wearing ${player.name}'s ${it.n}. A rematch is coming.`:(q.boxes||[]).length?`${q.n} is still out there with ${player.name}'s unopened ${BOXES[q.boxes[0].tier].n}. Rumor says they haven't opened it either.`:`${q.n} hasn't forgotten about ${player.name}. Neither has the audience.`);}}
  {const k=C(player,"rivalKOs"),kl=C(player,"rivalKills");
    if(kl)lines.push(`${player.name} has ${kl} crawler kill${kl===1?"":"s"} to their name. ${"☠".repeat(Math.min(kl,10))} Other crawlers are giving them a wide berth.`);
    else if(k)lines.push(`${player.name} has knocked out ${k} rival crawler${k===1?"":"s"}. Nobody's sure whether to be impressed or worried.`);}
  if(!wearing(player).boots)lines.push(`${player.name} is still crawling barefoot. The floor is cold, sticky and full of opinions.`);
  if(player.gold>=500)lines.push(`${player.name} is carrying ${player.gold.toLocaleString()} gold. Every rival on the board has noticed.`);
  if(party&&party.doc){const n=partyMembers().length;lines.push(`${party.doc.name||"Their party"} is ${n} crawler${n===1?"":"s"} strong this week. Group chat is reportedly unhinged.`);}
  // Around the dungeon: a few rotating bits of gossip, reshuffled every hour
  {const hr=new Date().getHours(),r=srand(today()+"|tk|"+hr),pool=TICKER_FLUFF.slice();
    for(let i=pool.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
    const rv=()=>RIVALS[Math.floor(r()*RIVALS.length)][0];
    pool.slice(0,4).forEach(x=>lines.push(x.replace(/\{name\}/g,player.name).replace(/\{rival\}/g,rv).replace(/\{rival2\}/g,rv)));}
  lines.push(`Now watching: ${fmtViewers(player.viewers)} viewers.`);
  lines.push(SPONSORS[(new Date().getDate()+new Date().getHours())%SPONSORS.length]);
  const html=lines.map(esc).join("<i>✦</i>");
  if(run.dataset.html===html)return;
  run.dataset.html=html;run.innerHTML=html;
  run.style.setProperty("--tkdur",Math.max(35,Math.round(html.length/9))+"s");
}

/* Gossip for the news ticker. {name} is the player, {rival}/{rival2} a crawler from the rankings. */
const TICKER_FLUFF=[
  "{rival} was seen arguing with a vending machine on Floor 2. The vending machine is winning.",
  "Sources confirm {rival} has been sleeping in a mimic. The mimic has asked for privacy.",
  "{rival} and {rival2} were spotted sharing a sandwich. Alliance, or lunch? Experts disagree.",
  "{rival} claims to have found a secret room. It was a closet. They're still in it.",
  "A goblin union has filed a complaint about working conditions in the lower corridors.",
  "Maintenance reminds crawlers not to lick the glowing moss. Again.",
  "The safe room's coffee machine has been upgraded from 'hostile' to 'unhelpful.'",
  "Lost and found: one boot, left foot, slightly haunted. Ask at the front desk.",
  "{rival} has started charging admission to watch them do dishes.",
  "Ratings spike as {name} finishes something they've been avoiding for weeks.",
  "Viewers vote {name} 'Most Likely To Reorganize A Dungeon Instead Of Clearing It.'",
  "An ooze on Floor 1 has learned to spell its own name. It's spelling it wrong.",
  "The announcer would like to remind everyone that the stairwell is not a suggestion.",
  "{rival} has been banned from the merchant's stall for 'excessive haggling and light arson.'",
  "Reminder: shrines are for healing, not for drying your socks. You know who you are.",
  "A crawler on Floor 4 reportedly finished their whole to-do list. Scientists are being called in.",
  "{rival} is selling 'productivity tips' scrawled on a napkin. Ten gold. The napkin is used.",
  "The pet daycare has hit capacity. Most of the capacity is one very large slime.",
  "Sponsors report record sales of Scrolls of Extension. Nobody is surprised.",
  "{name}'s pet has been seen stealing snacks from {rival}'s backpack. No charges filed.",
  "Weather in the dungeon today: damp, with a 60% chance of something dripping on you.",
  "{rival} insists the trap on Floor 2 'started it.'",
  "A loot goblin was spotted wearing three hats. Investigators believe the hats are stolen.",
  "The dungeon's suggestion box has been eaten. Management calls this 'feedback.'",
  "{rival2} challenged {rival} to a duel. They are now arguing about the rules of the duel.",
  "Today's motivational quote, from the walls of Floor 3: 'Just one more room.' It's carved in blood. Probably ketchup.",
  "{name} has been rated 'surprisingly hard to kill' by a panel of very disappointed monsters.",
  "Scientists confirm the mob packs are breeding. Scientists have since stopped answering emails.",
  "A crawler tried to bribe the stairwell. The stairwell declined. It has standards.",
  "{rival} wants everyone to know they 'let' that mob pack win.",
  "The audience has started a petition to give {name} better boots.",
  "Overheard in the safe room: 'I'll do it tomorrow.' The quest heard. The quest remembers."];