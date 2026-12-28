// The evenings at the fence: how the story begins. Every word the player reads until the wood is in this file.
// Played in the wide meadow (meadow3d/level/story.js). After a change: npm test && npm run build:level (see README).
//
// Who speaks:
//   no name       a stage direction. Nobody sees it; it says what happens
//   + [answer]    what the player can say: bubbles at the lower edge, or buttons if it follows App lines
//   App:          the start screen. All lines up to the next question make one page, the answers are its buttons
//   Nightcap:     the sheep in front, with the blue nightcap
//   News:         the worried one
//   Colleague:    one more that is on duty
// @name is the player's name. It is always evening here: whoever opens the app wants to sleep.
// Tags:
//   # fx: name    the picture plays this scene first, then the line appears; several run one after the other
//   # hold: 2     seconds a bubble stays before the story goes on (without it: as long as it takes to read)
//   # shout, # whisper       the shape of the bubble
//   # as: head, fact, tip, small      what an App line is on its page (without it: plain text)
//   # logo, # sheep: leap | lie | nap, # ask: name      the page shows the name of the game, which sheep, a field for the name
// Scenes:
//   evening 2 10  the second evening begins; it takes 10 sheep to fall asleep
//   count 5       until 5 more sheep are counted       gloom      the sheep lose heart, jump lower, and stare in the end
//   dream         right before sleep: once the eyes are shut, the dream about work (meadow3d/level/dream.js), about 30 seconds
//   dream mist    the second dream (dreammist.js), about 22 seconds
//   dream ball    the third (dreamball.js), about 27 seconds: the family plays ball, the ball goes missing, the moon, the arms.
//   sleep         the player sleeps, until a tap       gate_open, colleague, all_look, back_to_work
//   arm, pull, nightcap_falls, five_come, look_at_cap, look_left, look_at_player, huddle, step_forward, come_close, knock
//   tell_all, look_around, very_quiet, get_up, wait, lie_down       News talks to the player, and the four behind it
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
Dark, and quiet. # fx: sleep
-> evening_2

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
Dark, and quiet. # fx: sleep
-> evening_3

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
Nightcap: Baa! # shout # hold: 0.95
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
    News: How did you know?
- News: Nightcap is gone! # shout
News: I mean, Benjamin AND Nightcap are gone.
News: I said so yesterday. Nobody listened.
News: Something very strange is happening.
+ [What did you see?]
    News: An arm. A very long one.
    News: With buttons on it. Round ones.
    Colleague: And it was wet. # whisper
+ [Maybe they just went for a walk?]
    News: Nightcap never goes for a walk.
    News: Not without the nightcap.
- They all look at the nightcap in the grass, and at the player again. # fx: look_at_cap # fx: look_at_player
News: What shall we do?
+ [We’ll look for them.]
    News: We? # whisper
    News: You said we!
+ [I don’t know.]
    News: Oh, good. I thought it was only us.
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
News: Good night, @name. # whisper
News: You’ll come back tomorrow, won’t you? # whisper
+ [I promise.]
+ [I’ll try.]
// a lead: Benjamin was not taken, he went off to do something and meant to come back
- News: That’s what Benjamin said. # whisper
News goes back and lies down by the nightcap, and the eyes of the player fall shut. # fx: nod_off
The third dream: a family plays ball, the way a child would draw it, and the ball goes missing. # fx: dream ball
Dark, and quiet. # fx: sleep
// the fourth evening is not written yet
-> END
