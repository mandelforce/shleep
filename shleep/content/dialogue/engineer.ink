// The example conversation from the brief, wired to the engine.
VAR lighthouse_built = false

=== engineer_sheep ===
Engineer: I've been working on something. # anim: earFlick
+ [What is it?]
    Engineer: A lighthouse!
    Engineer: But there's no sea here.
    -> lighthouse_conversation
+ [Why build a lighthouse?]
    ~ change_relationship("engineer", 1)
    Engineer: I want to see what's beyond the hills.
    -> lighthouse_conversation
+ [Maybe you should build a telescope instead.]
    ~ add_dream_ingredient("telescope")
    Engineer: Hmmm. That might actually work.
    -> END

=== lighthouse_conversation ===
{ lighthouse_built:
    Engineer: It looks different at night.
- else:
    Engineer: One day, you'll see it shining.
}
-> END
