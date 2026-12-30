// The evenings at the fence: how the story begins. Every word the player reads until the wood is in this file.
// Played in the wide meadow (meadow3d/level/story.js). After a change: npm test && npm run build:level (see README).
//
// Who speaks:
//   no name       a stage direction. Nobody sees it; it says what happens
//   + [answer]    what the player can say: bubbles at the lower edge, or buttons if it follows App lines
//   App:          the start screen. All lines up to the next question make one page, the answers are its buttons
//   Nightcap:     the sheep in front, with the blue nightcap
//   News:         the worried one
//   Colleague:    one more that is on duty, and says "Shhh!"
//   Wooly:        soft, eats when it is worried
//   Dolly, Mary:  twins
//   Merchant:     comes on the sixth evening with a cart. The shopkeeper from the hat shop on the mountain
//   Sheep:        whoever was tapped last
//   + [(Name)]    not a bubble: the player taps this sheep in the meadow
// @name is the player's name, @n… its first half: whoever says it falls asleep over it. It is always evening here: whoever opens the app wants to sleep.
// Tags:
//   # fx: name    the picture plays this scene first, then the line appears; several run one after the other
//   # hold: 2     seconds a bubble stays before the story goes on (without it: as long as it takes to read)
//   # shout, # whisper       the shape of the bubble
//   # mood: happy, excited, calm, worried, sad, cross, skeptical, afraid      its face while it speaks: mouth, eyes, lids and ears. Without it the mouth
//                 follows the words (meadow3d/level/speech.js) and the eyes stay as the scene has left them. For moves there is # fx
//   # pose: crossed             the front legs of a sheep that stands on its hind feet (so far only News, right in front of the screen):
//                 glass (hooves on the screen), down, crossed, hip (one), hips (both), together (in front of the chest), up, shrug, think
//                 (hoof at the chin), wave. It stays until the next # pose; # pose: auto leaves it to the mood again, which brings its own:
//                 skeptical crossed, afraid together, excited up, cross hips, sad down, the others glass
//   # as: head, fact, tip, small      what an App line is on its page (without it: plain text)
//   # logo, # sheep: leap | lie | nap, # ask: name      the page shows the name of the game, which sheep, a field for the name
//   # pop         App lines on a card over the meadow, not on the start screen
//   # push        not said now: the message on the phone at the end of the next day; # at: 10:47 pm is the time on it
//   # note        a line without a name that is read after all: it stands on a slip of paper
//   # remind      not said now: the next scene says it if the player does nothing for a while
// What the game remembers (the dev menu writes these, too; the flags are declared in content/world/flags.json):
//   ~ set_flag("promised", true)                          below a line or an answer; it stays for all evenings to come
//   {get("flags.promised"): News: You promised! # shout}  only said if that happened. {not get("flags.promised"): …} for the other case
//   + {get("flags.promised")} [I promised]                an answer that is only there then. One answer must always be there
// Scenes:
//   evening 2 10  the second evening begins; it takes 10 sheep to fall asleep
//   count 5       until 5 more sheep are counted       gloom      the sheep lose heart, jump lower, and stare in the end
//   dream         right before sleep: once the eyes are shut, the dream about work (meadow3d/level/dream.js), about 30 seconds
//   dream mist    the second dream (dreammist.js), about 22 seconds
//   dream ball    the third (dreamball.js), about 27 seconds: the family plays ball, the ball goes missing, the moon, the arms.
//   dream train   the fourth (dreamtrain.js), about 40 seconds: the way home, the house goes by, the damp sheep leaves through the window
//   dream bubble  the fifth (dreambubble.js), about 37 seconds: sheep, letters and phones in bubbles, the family in one of them, and a tentacle
//   sleep         the player sleeps; then a day goes by (meadow3d/level/day.js), and the app waits to be opened
//   gate_open, colleague, all_look, back_to_work
//   arm, pull, nightcap_falls, five_come, look_at_cap, look_left, look_at_player, huddle, step_forward, come_close, knock
//   tell_all, look_around, very_quiet, get_up, wait, lie_down       News talks to the player, and the four behind it
//   evening 4 0   an empty fence; nothing is counted. Its scenes are in meadow3d/level/search.js: explore (until the player has found
//                 the five), news_comes, news_goes, report, to_pond, find_bell, gather_pond, wear_bell, koi_peeks (and falls asleep)
//   evening 5 10  the five at the pond, News with the bell. Its scenes are in meadow3d/level/bubbles.js: hear_pond (until the player looks there),
//                 koi_dives, bell_off, go_quiet, koi_nods, koi_shakes, silence, look_hill, wooly_sleeps, shake_heads, to_fence, last_lap
//   bubble rod    the koi blows a bubble with a picture: rod, line, light, dark; with a 1 after it, a bigger one
//   count_laps 5  until 5 more sheep are counted, while they walk back through the gate; push_wooly counts for 2
//   evening 6 10  the five on the hill. Its scenes are in meadow3d/level/balloons.js: hear_hill (until the player looks there), look_up, look_round,
//                 cart_comes, show_balloons, hats (the player dresses them), give_balloon (Wooly gets it), wind_takes, tower (the player taps),
//                 show_cap, long_look, guard_cap, last_balloon, who_goes, float_up (the player steers), from_below, balcony, lamp_on, over_sea,
//                 home_again, all_lie, light_passes, last_float (Wooly is the last sheep)
//   begin_anew    somebody else plays: the page starts again
//   nod_off       News lies down too, and the player falls asleep without counting

=== first_time ===
App: If you can’t sleep, just count the sheep. # logo
+ [Begin]
- -> name

=== name ===
App: Oh. Hello there. # as: head # sheep: lie # ask: name
App: Who can’t sleep tonight?
App: It stays on this device. # as: small
+ [That’s me]
- App: Good to have you, @name. # as: head # sheep: nap
App: Sleep mends the body and tidies the mind. Most adults need at least seven hours a night.
App: Awake for weeks? Please talk to a doctor. # as: small
+ [Go on]
- App: We do it the old way. # as: head
App: For centuries, people have counted sheep to fall asleep. Tap each one as it jumps.
App: Count along in your mind. It works better that way. # as: tip
+ [Count the sheep]
- -> first_evening

// somebody who was here before, but never fell asleep
=== evening_1 ===
App: Good evening, @name. # as: head # logo
App: {&Sleep awaits.|The sheep are already lining up.|Put the day down. The meadow has kept your place.|Nothing left to do today, only sheep to count.|Everyone is here tonight. We counted twice.}
+ [Let’s count]
    -> first_evening
+ [Not @name?]
    -> name

=== first_evening ===
Everything works. # fx: evening 1 10 # fx: count 10
Nightcap: Good night, @name. # whisper # hold: 0
The first dream is about work. All is calm until the player takes the chair; then the sheep bring papers, and every tap is a stamp: DONE. The last one is a child's drawing, and it gets LATER. # fx: dream
-> day_1

=== evening_2 ===
App: Good evening, @name. # as: head # logo
App: You’ll be sleeping in no time.
App: Sheep get by on about four hours of sleep a night. # as: fact
+ [Let’s count]
+ [Not @name?]
    -> name
- Half of them have jumped when somebody comes running from the right and throws the gate open. # fx: evening 2 10 # fx: count 5 # fx: gate_open
News: Benjamin is missing! # shout
Nightcap: Shh! We’re working. # whisper # fx: colleague
News: But Benjamin is GONE! # shout
Colleague: Shhh! # whisper
Nightcap: Not in front of The Client. # whisper
And only now do they all look at the player. # fx: all_look
News: Baa.
Nightcap: Never break character. # whisper
The gate stays open, unless the player shuts it. They go on jumping next to it. # fx: back_to_work # fx: count 5
Nightcap: Good night, @name. # whisper # hold: 0
The second dream: clouds, and small things from home that never get quite sharp. A round glow comes back again and again. Then a sheep in the mist, seen from behind. A bell, and it walks on. # fx: dream mist
-> day_2

=== evening_3 ===
App: Good evening, @name. # as: head # logo
App: You may have noticed small glitches last night. Everything is okay and working as intended.
App: Octopuses change colour in their sleep. # as: fact
+ [Let’s count]
+ [Not @name?]
    -> name
- The gate is shut again. It takes longer than it should. # fx: evening 3 14 # fx: gloom # fx: count 14
Nightcap: Good night, @name. # whisper # hold: 0
The eyes are falling shut when an arm comes over the grass. # fx: arm
Nightcap: Baa! # shout # hold: 0.95 # mood: worried
It is pulled out of the picture. The nightcap does not notice at first. # fx: pull # fx: nightcap_falls
Nobody jumps any more. Five of them come, and nobody says a word. # fx: five_come
First they look at the nightcap. # fx: look_at_cap
Then to the left, where the arm has gone. # fx: look_left
Then at the player. # fx: look_at_player
They move closer together and seem to discuss something. # fx: huddle
One of them slowly takes a step forward, looks shyly to both sides, and takes another. # fx: step_forward
It comes right up to the screen, stands up on its hind feet, and knocks. # fx: come_close # fx: knock
It looks the player in the eye, and knocks again. # fx: knock
News: Baa?
News: I mean… hello?
+ [Hey!]
+ [Hello!]
- -> hello

// News has never talked to a player before. Side paths come back to "problem"
=== hello ===
News: Oh wow. You CAN speak!
It calls to the others over its shoulder, and they all stare. # fx: tell_all
News: Everyone! The Client can SPEAK! # shout
Colleague: Shhh! # whisper
News: Thank the shepherd! # whisper
+ [Of course. Why wouldn’t I?]
    News: Well… you never did.
    News: You arrive. You stare at us jumping over a fence.
    News: And then you just leave.
    ++ [I didn’t know I could talk here.]
        News: You can! And we need your help.
        -> problem
    ++ [I just wanted to sleep.]
        -> worried
+ [I need to sleep!]
    -> worried

=== worried ===
It looks back at the others, left and right, and at the player. # fx: look_around
News: Well… we have a problem.
+ [Tell me.]
    -> problem
+ [I have no time for this!]
    -> no_time

=== no_time ===
News: Oh. Of course. You’re busy.
News: Sorry. We’ll be quiet.
The others lie down, News shuts its eyes, and all are very quiet. It lasts too long. # fx: very_quiet
News: Are you asleep? # whisper
+ [No.]
- News: Us neither. # whisper
They get up again. # fx: get_up
-> problem

=== problem ===
News: I’m Newton. Everybody calls me News.
News: And I have news. # whisper
+ [Good news?]
    News: No.
+ [Bad news?]
    News: How did you know? # mood: skeptical
- News: Nightcap is gone! # shout
News: I mean, Benjamin AND Nightcap are gone.
News: I said so yesterday. Nobody listened.
News: Something very strange is happening. # mood: afraid
+ [What did you see?]
    News: An arm. A very long one. # mood: worried
    News: With buttons on it. Round ones.
    Colleague: And it was wet. # whisper
+ [Maybe they just went for a walk?]
    News: Nightcap never goes for a walk.
    News: Not without the nightcap.
- They all look at the nightcap in the grass, and at the player again. # fx: look_at_cap # fx: look_at_player
News: What shall we do? # pose: shrug
+ [We’ll look for them.]
    News: We? # whisper # pose: auto
    News: You said we!
+ [I don’t know.]
    News: Oh, good. I thought it was only us. # pose: auto
- News: Nightcap would know what to do.
News: Nightcap would say: first, everybody sleeps.
-> good_night

=== good_night ===
Nobody moves. They wait for something. # fx: wait
News: It’s just… somebody always says it. # whisper
+ [Good night, everyone.]
- News: Attention! The Client says good night! # shout
Colleague: Shhh! # whisper
They lie down, one after the other. # fx: lie_down
News: Good night, @name. # whisper # pose: wave
News: You’ll come back tomorrow, won’t you? # whisper # mood: worried # pose: together
+ [I promise.]
+ [I’ll try.]
// a lead: Benjamin was not taken, he went off to do something and meant to come back
- News: That’s what Benjamin said. # whisper # mood: sad # pose: auto
News goes back and lies down by the nightcap, and the eyes of the player fall shut. # fx: nod_off
The third dream: a family plays ball, the way a child would draw it, and the ball goes missing. # fx: dream ball
-> day_3

// ---- the fourth evening: the App opens the view to the right, as far as the pond and the big oak
VAR wooly_met = false
VAR twins_met = false
VAR colleague_met = false

=== evening_4 ===
~ wooly_met = false
~ twins_met = false
~ colleague_met = false
App: Good evening, @name. # as: head # logo
App: Did a sheep talk to you? This is a known glitch. Please ignore it.
+ [Let’s count]
+ [Not @name?]
    Everything begins anew, for somebody else. # fx: begin_anew
    -> name
- The fence. Nobody is there; only the nightcap still lies in the grass. # fx: evening 4 0
App: Dear subscriber, # pop # as: head
App: thank you for your trust and loyalty in shleep. # pop
App: The latest version has an extended view into the meadow, for your counting pleasure. # pop
App: Drag the screen, or press left or right. # pop # as: tip
+ [Wonderful]
- App: You have not used your new view yet. Sheep available here: 0. # remind
The player looks about: past the pond, where only a shy koi lives, to the big oak. There they are, all five. # fx: explore
Colleague: Somebody has to lead the expedition.
Dolly: Nightcap always leads.
Colleague: Nightcap is gone. That’s WHY there is an expedition.
Wooly: I could carry the snacks.
News sees the player, comes running and stands up on its hind feet. # fx: news_comes
News: You came back! # shout # mood: excited
News: Listen. We’re all in this together.
News: We need to find Benjamin. And we won’t stop looking.
News: Can you ask around? They tell me nothing. I’m too loud. # whisper
+ [I’ll ask them.]
+ [Who is who?]
    News: What do you mean? You can SEE who is who. # mood: skeptical
- News goes back, and everybody does what they do best. # fx: news_goes
-> ask

// whoever the player taps; the view moves closer. Nobody says "fishing": each knows one odd thing
=== ask ===
{wooly_met && twins_met && colleague_met: -> fishing}
+ [(Wooly)] -> wooly
+ [(Twins)] -> twins
+ [(Colleague)] -> colleague
+ [(News)]
    News: Have you asked all of them?
    News: I’ll wait here. Very quietly. # whisper
    -> ask

=== wooly ===
{wooly_met: -> again}
~ wooly_met = true
Wooly: Mmh? Oh. Hello. # whisper
Wooly: Sorry. I eat when I’m worried.
+ [When did you last see Benjamin?]
+ [Are you very worried?]
    Wooly: This was a much bigger meadow yesterday.
- Wooly: Benjamin always lets me lean on him. I’m very soft, you know.
Wooly: But lately he was a bit damp.
-> ask

=== twins ===
{twins_met: -> again}
~ twins_met = true
Dolly: If anyone is a clone, it’s YOU.
Mary: I was here first!
Dolly: That’s what a clone would say.
+ [Excuse me… Benjamin?]
+ [Which one of you is Dolly?]
    Dolly: Me! # shout
    Mary: Me! # shout
- Dolly: He came late to work. Every evening.
Mary: With a long stick.
Dolly: I wanted to say that!
-> ask

=== colleague ===
{colleague_met: -> again}
~ colleague_met = true
Colleague: Shhh! I’m on duty. # whisper
+ [What are you guarding?]
    Colleague: The fence. # whisper
    ++ [The fence is over there.]
        Colleague: … It’s a big job. # whisper
+ [Did Benjamin say anything?]
- Colleague: He asked me to be quiet, once. Me! # whisper
Colleague: He said I’d scare them away. # whisper
-> ask

=== again ===
Sheep: {~We have no time! You interviewed me already.|Again? I’m the same sheep as before.}
+ [Sorry. You all look alike.]
    Sheep: {~WE look alike? Have you ever seen yourselves on a train?|You stared at us for three evenings. And you didn’t look once?|I have a completely different nose.}
+ [Sorry, my mistake.]
    Sheep: It happens. Mostly to you.
- -> ask

=== fishing ===
They all look at News. # fx: report
News: And? What did they say?
+ [He was damp. He had a stick. It had to be quiet.]
- News: Damp… a stick… quiet…
News: He is a very wet, very quiet tree?
+ [He goes fishing!]
- News: FISHING! # shout # mood: excited
Colleague: Shhh! # whisper
News: The pond! Come on! # whisper
News: Over here! # shout # remind
News runs ahead. The koi hides at once. # fx: to_pond
Something blinks in the grass; the player taps it. A small bell rings. # fx: find_bell
News: That’s Benjamin’s bell. # whisper
News: He never takes it off. Never!
+ [Maybe he lost it.]
    News: It’s not lost. Look. He folded the ribbon.
+ [I’ve heard it before.]
    News: Where? # whisper
    ++ [In a dream.]
        News: … # whisper # hold: 2
- News: Why would he take it off?
+ [Bells scare fish.]
- News: Bells… scare… fish.
News: So nobody took him. He went fishing! # shout
News: And he didn’t come back. # whisper # mood: sad
The others have come after them. # fx: gather_pond
News: I’ll wear it for him. Only until he’s back.
It puts the bell on, which rings with every step. # fx: wear_bell
Colleague: Shhh! # whisper
News: Sorry. # whisper
They wait. This time nobody has to explain why. # fx: wait
+ [Good night, everyone.]
- They lie down round the pond. # fx: lie_down
News: Good night, @name. # whisper
The eyes grow heavy. The koi puts its head out of the water, looks at the bell and at the player, and is gone. The last sound is the bell. # fx: koi_peeks
The train home. Next stop: Home, says the display, and the lit window goes past, twice. A bell; the train stops, the doors stay shut. A damp sheep with a fishing rod leaves through the window. Somebody small draws a sheep on the pane. # fx: dream train
-> day_4

// ---- the fifth evening: the koi saw everything. It does not speak, it blows bubbles with pictures in them, and only when it is quiet.
// A bubble that is tapped bursts; the koi blows it again. The App says nothing here
=== evening_5 ===
App: Good evening, @name. # as: head # logo
App: Last night you walked a long way and counted 0 sheep. That’s okay. Let’s try again.
App: Goldfish can remember things for months. # as: fact
+ [Let’s count]
+ [Not @name?]
    Everything begins anew, for somebody else. # fx: begin_anew
    -> name
- The fence is empty. A bell rings, on the right: all five stand round the pond. # fx: evening 5 10 # fx: hear_pond
Wooly: I offered it grass. It doesn’t like grass.
News: It looked at us last night! It KNOWS something! # shout
The bell rings, and the koi is gone. # fx: koi_dives
Colleague: SHHH! # shout
+ [News, your bell.]
- News: Oh. # whisper
It takes the bell off, folds the ribbon and lays it in the grass. # fx: bell_off
News: That’s how he did it. # whisper
It gets quiet. The koi comes up and blows a bubble: a sheep with a long stick. # fx: go_quiet # fx: bubble rod
Dolly: That’s me!
Mary: That’s ME!
+ [Benjamin!]
+ [A sheep with a very thin tree.]
    The same once more, only bigger. # fx: bubble rod 1
    News: Benjamin! # whisper
- The koi nods. Then the end of a fishing line, with nothing on it. # fx: koi_nods # fx: bubble line
Wooly: He forgot the hook!
+ [Poor Benjamin.]
    The koi shakes its head, and blows it again, bigger. # fx: koi_shakes # fx: bubble line 1
    Colleague: He never forgets anything. # whisper
+ [Maybe he didn’t want to catch anything.]
- News: Then why did he go fishing?
Wooly: It’s nice and quiet here. # whisper
The koi nods. For a moment nobody says anything. Then something tall, with light on top. # fx: koi_nods # fx: silence # fx: bubble light
Wooly: A carrot!
Colleague: A guard. A very tall one. # whisper
+ [A birthday cake?]
    Wooly: For whom? # whisper
    The same once more, only bigger. # fx: bubble light 1
+ [A lighthouse.]
- News: The lighthouse! On the hill! # shout # mood: excited
The lighthouse again, but dark, and a small sheep on its way there. Nobody guesses. They all look to the left. # fx: koi_nods # fx: bubble dark # fx: look_hill
News: The light is out. # whisper # mood: worried
News: He went to see why. # whisper # mood: worried
+ [Let’s go right now!]
    News: Yes! # shout # mood: excited
    Nobody moves. Wooly is asleep on its feet, with its eyes open. # fx: wooly_sleeps
+ [Tomorrow. I have an early meeting.]
    News: What’s a meeting?
    ++ [Many people sit together, and nobody may leave.]
        Wooly: We have that. It’s called a flock.
- News: We’re a bit tired. We can’t sleep until you do.
+ [But you lay down every night!]
- News: We just lie there with our eyes closed. # whisper
+ [I do that, too.]
+ [Then I’d better count.]
+ [I’ve already paid for this month.]
    Wooly: Paid whom? # whisper
    ++ [Are you guys getting paid for this?]
        They all look round at each other. Then they shake their heads. # fx: shake_heads
- News: No hurry. # whisper
Wooly: I’m somebody else. # whisper # remind
Back at the fence. They jump, and walk back through the gate on tiptoe, to jump once more. Whoever is tapped on the way back says the line above. # fx: to_fence # fx: count_laps 5
Wooly stops in front of the fence, asleep. The twins push it over. # fx: push_wooly
Dolly: That counts double.
The last ones. Then News lies down in the gateway. # fx: count_laps 3 # fx: last_lap
News: Good night, @n… # whisper # hold: 2.4
The fifth dream: everything floats in bubbles. One of them has a day in it. In the end the player is in a bubble, too, and a large tentacle comes. # fx: dream bubble
-> day_5

=== evening_6 ===
App: Good evening, @name. # as: head # logo
App: Based on your interests: nightcaps.
App: The first passengers of a hot air balloon were a sheep, a duck and a rooster. # as: fact
+ [Let’s count]
+ [Not @name?]
    Everything begins anew, for somebody else. # fx: begin_anew
    -> name
- The fence is empty. The bell rings, on the left this time: all five stand on the hill, in front of the dark lighthouse. # fx: evening 6 10 # fx: hear_hill
News: Locked! But there’s a note! # shout
Back in five minutes. # note
News: Any moment now! # mood: excited
Colleague: There’s moss on it. # whisper
+ [Hello? Benjamin?]
+ [Is there another way in?]
- They look up. High up on the balcony a small door stands open. # fx: look_up
Dolly: Somebody would have to fly.
Everybody looks at somebody else. # fx: look_round
A cart comes jingling up the path. Everything on it has the face of Nightcap. # fx: cart_comes
Merchant: Nightcaps! Mugs! Socks! # shout # mood: happy
News: That’s Nightcap! # shout
Merchant: You know him? He’s been selling very well since he’s gone. # mood: happy
Colleague: He’s been gone for THREE DAYS.
Merchant: Then we’re early! # mood: excited
+ [Do you have anything that flies?]
- Merchant: Three balloons. Last ones. # fx: show_balloons
+ [How much are they?]
- Merchant: What have you got?
They all look at each other. # fx: look_round
Wooly: Grass. # whisper
// the first balloon
Merchant: Hm. Nobody ever looks good in my hats. # mood: sad
App: Tap the sheep. The sillier, the better. # remind
The player puts hats on the sheep. The sillier, the happier the merchant. # fx: hats
Merchant: Finally, somebody who can wear it! The balloon is on the house. # mood: happy
Wooly gets it, and stands on tiptoe. # fx: give_balloon
Colleague: I’m on duty. In THIS. # whisper
// the second
The merchant unties the next one. The wind takes it, and it gets stuck on the roof of the keeper’s hut. # fx: wind_takes
Merchant: I said it’s on the house.
Mary: I’ll stand at the bottom!
Dolly: I’m ALWAYS at the bottom! # mood: cross
App: Tap when the one on top is close to the balloon. # remind
They climb onto each other’s backs and sway. # fx: tower
Wooly gets that one, too, and hovers. # fx: give_balloon
// the third
Wooly has brought something from the meadow, and puts it down in the grass. # fx: show_cap
Merchant: Is that… the REAL one? # whisper # mood: excited
Merchant: You can have everything. The whole cart!
+ [It’s not for sale.]
+ [The whole cart?]
    They all look at the player, for a long time. # fx: long_look
- Wooly puts itself in front of it. # fx: guard_cap
Wooly: He still needs it. # whisper
Merchant: … He’s real? # whisper
Nobody says anything. The merchant unties the last balloon. # fx: last_balloon
Merchant: Tell him I’m a big fan.
// up
News: Who goes?
They look round. Then they see it: Wooly has all three balloons, and no ground under its feet. # fx: who_goes
Wooly: One of us flew once. With a duck.
Dolly: He tells everyone. # whisper
Wooly: The duck didn’t even need the balloon.
+ [What was the sheep’s name?]
- Wooly: Montauciel. Like me. Wooly Montauciel. # mood: happy
App: Move Wooly to the left and right. # remind
It floats up, past the windows. The player steers it. A duck flies by. # fx: float_up
Wooly: It’s beautiful. # whisper # mood: happy
News: WHAT DOES HE SAY? # shout # fx: from_below
+ [He says it’s beautiful.]
+ [He says he forgot the snacks.]
    Wooly: I did. # whisper
- Nobody is up there. A fishing rod leans against the railing. Wooly goes in and switches on the lamp. # fx: balcony # fx: lamp_on
The light goes round over the sea: waves, waves, a boat, and just an arm. The next time the sea is empty. # fx: over_sea
Wooly: I’d like to come down now. # whisper # mood: afraid
Back at the fence. Wooly has kept one balloon and floats over so slowly that the others have to wait. Now and then the light passes. # fx: home_again # fx: count_laps 9
The others lie down. Only Wooly is still on its way. # fx: all_lie
News: He’s out there. # whisper
Colleague: It’s dark out there. # whisper # mood: worried
The light goes over the meadow. # fx: light_passes
Wooly: Not any more. # whisper
And this one is the last. # fx: last_float
News: Good night, @n… # whisper # hold: 2.4
-> day_6

// ---- the days between the evenings. Sun, moon, and late in the evening the message of the App (# push, # at: the time on it): it wants to be opened.
// The player taps it, and the start screen of the next evening is there. All messages stand here.
=== day_1 ===
App: Your sheep are ready. # push # at: 10:47 pm
Night, then a day goes by. # fx: sleep
-> evening_2

=== day_2 ===
App: Your sheep are ready. # push # at: 10:47 pm
Night, then a day goes by. # fx: sleep
-> evening_3

=== day_3 ===
App: Your sheep are ready. # push # at: 10:47 pm
Night, then a day goes by. # fx: sleep
-> evening_4

=== day_4 ===
App: Your sheep are ready. # push # at: 10:47 pm
Night, then a day goes by. # fx: sleep
-> evening_5

=== day_5 ===
App: Your sheep are ready. # push # at: 10:47 pm
Night, then a day goes by. # fx: sleep
-> evening_6

=== day_6 ===
App: Your sheep are ready. # push # at: 10:47 pm
Night, then a day goes by. # fx: sleep
// the seventh evening is not written yet: the app opens with the sixth once more
-> END
