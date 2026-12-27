// The walk behind the bluebell path: the dark wood, the Kraken, shleep care and HQ.
// Played in the wide meadow (meadow3d/level/deep/deep.js). After a change: npm run build:level.
//
// Who speaks:
//   no name       words over the picture
//   App:          the voice of the company (hold line), also over the picture
//   Datenkrake:   the Kraken, counting itself to sleep
//   Helpy:        the robot, in the box with the answers
// Tags:
//   # fx: name    the picture plays this scene first, then the line appears; several run one after the other
//   # anim: name  Helpy's face (happy, sorry, stars, think, hold) or wave
//   # hold: 2     seconds the words stay before the story goes on
//   # gap: 0.7    the words fade, and it stays quiet for this long
// Scenes: wood, light (the player taps, walks on, one light goes out), trunks, lake, hold_music, house, counter,
//   capsule, night, letter_kraken, letter_sleep, letter_human, put_away, pipe, hq, count,
//   window (the player's own desk), draft (the next sheet on it; waits for a tap), window_back, eye_closes

=== forest ===
Go deeper # fx: wood # hold: 0
One light goes to sleep. # fx: light
Nobody has counted sheep this far in. # fx: light # fx: light
One light left. # fx: light # fx: light # fx: light
App: Thank you for holding. # fx: trunks # fx: lake # fx: hold_music # hold: 2.7 # gap: 0.7
App: Your nightmare is important to us. # hold: 3 # gap: 0.7
App: You are number 5 in the flock. # hold: 2.8 # gap: 0.7
Ask for help # fx: house # hold: 0
-> counter

=== counter ===
~ temp kraken = true
~ temp sleep = true
~ temp human = true
Helpy: Hello, valued sleeper! I am SO happy you walked all this way. What can I make wonderful for you? # fx: counter
- (questions)
+ {kraken} [There is a Kraken in your forest]
    ~ kraken = false
    ~ inc("asked_helpy", 1)
    ~ remember("helpy", "asked_about_kraken", 1)
    Helpy: Oh no! I hear you. I am a very good hearer. Is your Kraken big, or also big? # anim: sorry
    + + [Big]
    + + [Also big]
    - - Helpy: Wonderful. I will tell HQ that you love it. # anim: think # hold: 0.7
    -> send_to_hq ->
    Helpy: An answer! In only nine hours! I am crying oil. Did this solve everything? # fx: letter_kraken
    + + [Yes]
    + + [Also yes]
    - - -> answered
+ {sleep} [I would just like to sleep]
    ~ sleep = false
    ~ inc("asked_helpy", 1)
    ~ remember("helpy", "asked_to_sleep", 1)
    Helpy: Sleep! My favourite product! To help you sleep, please stay awake for a short survey of 240 questions. # anim: stars
    + + [No, thank you]
    + + [Also no, thank you]
    - - Helpy: Noted: the sleeper loves surveys. Off it goes! # anim: think # hold: 0.7
    -> send_to_hq ->
    Helpy: They wrote back! HQ never sleeps either. Did this solve everything? # fx: letter_sleep
    + + [Yes]
    + + [Also yes]
    - - -> answered
+ {human} [Can I talk to a human?]
    ~ human = false
    ~ inc("asked_helpy", 1)
    ~ remember("helpy", "asked_for_human", 1)
    Helpy: Of course! I will find you a human right away. Would you accept a sheep? # anim: happy # anim: wave
    + + [A sheep is fine]
    + + [Yes please, a sheep]
    - - Helpy: Perfect choice! I will ask HQ to be human. # anim: think # hold: 0.7
    -> send_to_hq ->
    Helpy: So warm. So many arms. Did this solve everything? # fx: letter_human
    + + [Yes]
    + + [Also yes]
    - - -> answered
+ {not (kraken and sleep and human)} [Where does that pipe go?]
    -> pipe
- (answered)
{ kraken or sleep or human:
    Helpy: I knew it! You are my best case today. You are my only case ever. What else can I make wonderful? # fx: put_away # anim: happy # anim: wave
- else:
    Helpy: I knew it! Everything is solved now. I will miss you automatically. # fx: put_away # anim: happy # anim: wave
}
-> questions

=== send_to_hq ===
Helpy: Let me look into that for you… # fx: capsule # hold: 1.6
Nine hours later # fx: night # hold: 2.2
->->

=== pipe ===
Helpy: To HQ! Where your letters live. Nobody has ever asked to see it. Please hold on to your wool. # anim: stars
+ [Follow the pipe]
- -> hq

=== hq ===
Over the trees, through the mist, to the city nobody can reach. # fx: pipe # hold: 0
shleep HQ # fx: hq # hold: 3.4 # gap: 0.8
~ set_flag("seen_hq", true)
It only wants to sleep. So it counts. # hold: 3.2 # gap: 0
Datenkrake: One. # fx: count # hold: 1.25
Datenkrake: Two. # fx: count # hold: 1.25
Datenkrake: Three. # fx: count # hold: 1.25
Datenkrake: Four. # fx: count # hold: 1.25
Datenkrake: Five. # fx: count # hold: 1.25
Datenkrake: Six. # fx: count # hold: 1.25
Datenkrake: Seven. # fx: count # hold: 1.25
One window is still lit. # hold: 2
There is a name on the desk. # fx: window # hold: 2.6 # gap: 0.4
App: Thank you for holding. # fx: draft # hold: 1.6
App: Your nightmare is important to us. # fx: draft # hold: 1.6
App: Everything is okay and working as intended. # fx: draft # hold: 1.6
You know this handwriting. # fx: draft # hold: 4.4 # gap: 0.6
~ set_flag("wrote_the_app", true)
App: Good night, valued sleeper. # fx: window_back # fx: eye_closes # hold: 4
Helpy: Your walk was rated five stars. By me. Come back when you cannot sleep!
+ [Back to the bluebells]
    -> END
+ [Walk again]
    -> forest
