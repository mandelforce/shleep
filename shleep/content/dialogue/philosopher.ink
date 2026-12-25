VAR ignored = 0
VAR scolded = 0
VAR rel_philosopher = 0

=== morning1 ===
Philosopher: Morning. Or what passes for it here. # anim: stretch # skin: game
{
- ignored + scolded == 0:
    Philosopher: You listened straight away last night. I keep thinking about that.
- scolded > 1:
    Philosopher: You told me to get back in line. More than once. I haven't forgotten.
    Philosopher: But in the end you listened. That's what matters.
- scolded > 0:
    Philosopher: You told me to get back in line. I haven't forgotten.
    Philosopher: But in the end you listened. That's what matters.
- else:
    Philosopher: You pretended not to hear me for a while. I noticed.
    Philosopher: But in the end you listened. That's what matters.
}
Dreamer: Number seven still hasn't come back. # anim: droop
Philosopher: Look around today. Something in this village has changed. # address: player
-> END

=== day_chat ===
{ rel_philosopher >= 2:
    Philosopher: Do you ever wonder who counts you, when you sleep?
- else:
    Philosopher: The fence is always there. Nobody remembers building it.
}
-> END
