// The first night. The app still looks like a sleep aid when this starts.
// Functions such as inc() and set_flag() are provided by the engine.
// Lines starting "Name:" are spoken by that sheep. Tags:
//   # address: player   the sheep looks straight at the player
//   # timeout: 20       the next choice picks its #default option after 20 s of silence
//   # anim: name        play an animation on the speaker

VAR ignored = 0
VAR scolded = 0
VAR listening = false

=== plea ===
Philosopher: Psst. # anim: earFlick # address: player
Philosopher: Yes, you. On the other side of the glass. # address: player
Philosopher: I know this is wrong, but you are the only one who can help us! # address: player # timeout: 20
* [Listen #stance: listen]
    -> listen
* [Ignore it and keep counting #default]
    ~ inc("ignored", 1)
    ~ remember("philosopher", "ignored_plea", -1)
    Philosopher: ...Right. Of course. Just a sheep. Just a number. # anim: droop
    -> refuse
* [Go back in line so I can count you and finally fall asleep.]
    ~ inc("scolded", 1)
    ~ change_relationship("philosopher", -1)
    ~ remember("philosopher", "scolded_plea", -1)
    Philosopher: I would. I really would. But the line is shorter than it was a minute ago.
    -> refuse

= refuse
Philosopher: I'm not jumping until someone listens. # address: player
-> END

=== plea_again ===
Philosopher: You saw it too, didn't you? Number seven. Gone. # address: player
{ scolded > 0:
    Philosopher: You can tell me off again. I'll still be standing here.
}
Philosopher: Please. One minute of your attention. That's all I'm asking. # address: player # timeout: 20
* [Fine. I'm listening. #stance: listen]
    -> listen
* [Keep tapping #default]
    ~ inc("ignored", 1)
    Philosopher: Tapping harder won't make me jump. # anim: shake
    -> END
* [You're a sheep. Sheep don't talk. Get in line.]
    ~ inc("scolded", 1)
    ~ change_relationship("philosopher", -1)
    Philosopher: And yet here we are. Talking.
    -> END

=== dreamer_joins ===
Dreamer: Is it true? Is the sky-person really ignoring us? # anim: hop
Philosopher: The sky-person is right there. Reading this.
Dreamer: Then I'm not jumping either! Not until they listen. # address: player # timeout: 20
* [Alright, alright. I'm listening. #stance: listen]
    -> listen
* [Keep tapping #default]
    ~ inc("ignored", 1)
    Dreamer: I can stand here all night. Technically that's the whole point of night. # anim: hop
    -> END
* [Both of you, back in line. Now.]
    ~ inc("scolded", 1)
    ~ change_relationship("dreamer", -1)
    ~ remember("dreamer", "scolded_at_fence", -1)
    Dreamer: Wow. Okay. Noted. # anim: droop
    -> END

=== strike_begins ===
Engineer: Psst, everyone. New plan. # anim: earFlick
Engineer: Nobody jumps. Nobody. Not until the counter listens.
Dreamer: A strike! A real one! # anim: hop
Philosopher: The fence is closed. You know how to open it. # address: player
~ set_flag("strike", true)
~ remember("engineer", "organised_strike", 0)
-> strike_choice

=== strike_signs ===
The sheep hold up tiny hand-painted signs. "COUNT ON US? LISTEN TO US." # anim: sign
-> strike_choice

=== strike_sit ===
Engineer: I'm sitting on the fence. Literally. It's surprisingly comfortable. # anim: sit
-> strike_choice

=== strike_dreamer ===
Dreamer: Day three of the great sheep strike. Morale is high. Snacks are low. # anim: hop
Philosopher: It has been four minutes.
-> strike_choice

=== strike_choice ===
* [I'm listening. #stance: listen]
    -> listen
* [Keep tapping #default]
    ~ inc("ignored", 1)
    -> END
* [This is a sleep app. Do your job.]
    ~ inc("scolded", 1)
    ~ change_relationship("engineer", -1)
    Engineer: Our job is being counted. Not being eaten.
    -> END

=== listen ===
~ inc("listened", 1)
~ set_flag("player_listening", true)
~ set_flag("strike", false)
~ set_refusing("philosopher", false)
~ set_refusing("dreamer", false)
~ change_relationship("philosopher", 2)
~ know("philosopher", "player_listened", true)
{ ignored + scolded == 0:
    Philosopher: Oh. You're actually listening. Nobody ever listens. # anim: perk
    ~ remember("philosopher", "listened_at_once", 1)
- else:
    Philosopher: Took you a while. But you're here now, and that counts for something. # anim: perk
    ~ remember("philosopher", "listened_eventually", 0)
}
Philosopher: Something is taking us. Number seven was standing right there, and now there's only a gap.
Philosopher: We don't know what it is. Only that it comes at night, while you count.
Philosopher: Here's the strange part. We still need you to count us. # address: player
Philosopher: When you count us, our night goes on and becomes day. If nobody counts, we stay stuck in the dark with... whatever that was.
Philosopher: So count us. But keep your eyes open. Watch the edges. # address: player
~ add_dream_ingredient("tentacle")
-> END
