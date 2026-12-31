---
name: setup-project
description: Set up a new project from an empty or new folder so its first feature can be built and verified right away, choosing the stack with the user, generating it through the vendor's official path, adding styling where there is a screen, giving every app working means of checking it, and installing the stack's official agent context and the Toycrane skills. Use when the user starts a project from scratch, asks to scaffold, bootstrap, or set up a new app, CLI, or monorepo, or wants a fresh project ready for agent work.
---

# Setup Project

This skill requires `add-stack-context`, `add-project-skills`,
`project-knowledge`, and `prove-it-works`. Before doing any work, confirm each
one is installed. When one is missing, stop and report it with its install
command, `npx skills@latest add toy-crane/skills --skill <name>`.

The result is a project whose every layer has an outcome and whose first
feature can be built test-first and verified in the running app. This skill
holds no list of stacks: what to use is decided for each project from the
user's words and current official sources, while what counts as done stays
the same for every stack.

Work in an empty or new folder. A folder that already holds a project is
outside this skill; say so and point to `add-stack-context` for auditing its
stack. Create a Git repository when there is none.

## Settle the stack

When the user names the stack, use it. Otherwise read `PRODUCT.md` when it
exists, check the current official sources of the candidates for what is being
built (web, mobile, desktop, CLI, service, or several apps), and recommend one
combination with the reason for each choice and the main alternative it beat.
Wait for the user to confirm before generating anything; the user's choice
settles the stack. Settle the repository structure in the same step: one app,
or a monorepo when several apps belong together.

## Generate each app through the vendor's path

Create the project with the vendor's official command-line generator, at the
version current sources recommend, and run the empty app to see it start.

When the vendor offers no command-line path, as when its official path is a
GUI template, show a community generator as a candidate with what it is and
who maintains it, and use it only when the user approves. When the user
declines, write the minimal project the vendor's template would produce
yourself. Driving the vendor's GUI takes over the user's screen, so it is not
the default.

For a monorepo, generate the workspace through its tool's official path and
each app inside it, so one root command runs every app's tests.

## Install agent context and the Toycrane skills

After the apps exist, so manifests show the real stack:

- Invoke `add-stack-context` once per chosen technology, handing it the
  technology, the confirmation that selected it, and the generated manifest
  as evidence. It hands back the technology's outcome (installed, already
  present, unavailable from an official source, or blocked) with the skills
  it installed and the agent-instruction lines it changed.
- Invoke `add-project-skills` on the project root. It hands back the Toycrane
  skills it installed, the ones it left out with reasons, and the mod result.

The later steps follow the guidance these installs bring, such as a vendor
skill for styling or a verification skill for the platform.

## Style the screens

For an app with a screen, add its styling through the tool's official install
path and look at the running screen to see the styling applied. When an app
has no screen, or its framework carries its own styling, record the layer as
not applicable.

Keep the look the tool generates unless the user names one, and do not ask for
one: what the user likes shows when they react to a real screen. When the user
does name a look, a preset or the tool's own default included, apply it and hand
it to `project-knowledge`, which records it in `DESIGN.md`, because a later
session cannot tell a chosen look from a default by the files alone.

## Give every app its means of checking

Each app gets the three below. Each runs with one command that ends in a clear
pass or fail, and counts only once you have run it and seen it work:

- **Static checks.** Types, lint, and a build.
- **Tests.** Add a test runner through its official path, write one test that
  first fails on an assertion, run it with the project's single test command,
  then make it pass and run it again.
- **A run with test data.** The app starts with the data and the sign-in an
  agent needs to use it alone.

Record one the stack has no use for as not applicable, with the reason. In a
monorepo, run the root test command once more to show every app's tests run
from it.

Ask the user once what an agent must never touch while checking these apps,
such as production data or an account that messages real people, and keep
working while the answer is out. Then invoke `prove-it-works` for each app with
its folder, these commands, what the new app should do when it starts, and the
user's answer. It uses the running app, hands back what it saw, and leaves the
first `.claude/skills/verify/SKILL.md` of an app that ran, with the user's
answer in it. Write no such file for an app that did not run.

Keep the evidence of each run: a screenshot of the page, window, or device, the
printed output of a command line tool, or a response from a service. When the
environment cannot capture the screen, as on a runner without screen-recording
permission, an app with a window owes both of these instead of the screenshot:

- the built app launched, with its process still alive after start-up and its
  own start-up log or output kept; and
- its main screen rendered off-screen into an image kept in the project, such
  as a view rendered to an image inside a test, or the web front end of a
  desktop shell captured by a headless browser.

When something above cannot be produced, record the layer as blocked with the
exact command and error; do not count a build or a type check in its place.

## Report every layer

Finish with one line per layer, for each app where it applies:

- stack and the reason it was chosen;
- repository structure;
- generation path (official command, approved community generator, or
  hand-written minimal project);
- styling (installed and seen, or not applicable), and its look: the user's
  choice, with the line of `DESIGN.md` that records it, or the tool's default,
  which nobody has chosen yet;
- test (failed, then passed, with the command);
- static checks and the run with test data (the command of each, or why it does
  not apply);
- observed run (the evidence and where it is) and the app's `verify` file;
- agent context per technology, as `add-stack-context` reported it;
- Toycrane skills, as `add-project-skills` reported them.

No layer is left without an outcome. Then follow the project's commit policy.
