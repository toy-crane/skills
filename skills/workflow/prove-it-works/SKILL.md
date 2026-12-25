---
name: prove-it-works
description: Prove a behavior change works by using the running app before calling it done. Use after changing what an app does, not for docs or tests alone.
---

# Prove It Works

Prove the change works, so nobody has to check it again by hand.

Take the intent from what was handed over, such as a spec's acceptance
criteria, approved screens, and target platforms, or from the user's request.
Never take it from what the code does.

For each app whose behavior the change affects, read
`.claude/skills/verify/SKILL.md` in that app's folder by its path before
starting anything, and follow it. With one app in the repository, that folder
is the root. The file says how to run and watch this app and what never to
touch; it does not list every check, so look for the ones the repository has
now. When an installed skill specializes in the changed surface, watch it
through that skill.

If there is no such file, work out how to run the app. Once you have run it and
seen it work, write the file to go in with this change, holding only what
worked: how to run it and sign in, where the result shows, the end-to-end test
command, and what never to touch. An app that did not start gets no file.
Correct a line in an existing file only when it proved wrong.

You are done when:

- you saw each criterion hold in the running app with this change loaded: on
  the screen, in the response, or in the output, wherever a user meets it, and
  on every platform the result claims
- each screen that has an approved reference matches it at the same state and
  size, in layout, content, and what is visible, not only in having the
  element
- the repository's own checks that cover this change passed, including the ones
  that guard the journeys it could break
- you tried to break the behavior next to the change, in a way the change
  itself suggests
- you reported what you did and saw, with evidence, and what you could not
  check

If the app does not start, or a criterion has no way to be seen, it is not
proven. Say where it stopped and what it needs. A passing build or test does
not stand in for it, and building the missing means is separate work.

Report a problem you find instead of fixing it here. Whoever made the change
fixes it and proves it again. When the same code was already proven over the
same scope, use that result.

Never touch production data or anything other people can see, and never reset or
erase a device that was not set up for this check.
