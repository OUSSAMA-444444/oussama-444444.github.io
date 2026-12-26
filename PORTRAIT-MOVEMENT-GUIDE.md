# Install animation skills for Codex, Claude Code or Antigravity

Start with Git and your preferred agent installed. Use a Bash terminal on Linux or macOS, or Git Bash on Windows. The commands below download four public skill repositories into your home directory. You can use them with any project.

## 1. Clone the skill repositories

Run these commands once. Keep the same terminal open for the next steps.

```bash
mkdir -p "$HOME/animation-skills"
cd "$HOME/animation-skills"
git clone https://github.com/CloudAI-X/threejs-skills.git
git clone https://github.com/greensock/gsap-skills.git
git clone https://github.com/pbakaus/impeccable.git
git clone https://github.com/KnowifyLab/Understand-Anything.git
```

## 2. Choose your agent

Run **one** of these lines to select the destination for your skills. These paths make the skills available across projects.

| Agent | Command |
| --- | --- |
| Codex | `destination="$HOME/.agents/skills"; provider=.agents` |
| Claude Code | `destination="$HOME/.claude/skills"; provider=.claude` |
| Antigravity | `destination="$HOME/.gemini/config/skills"; provider=.agent` |

For a single project, use its absolute path followed by `/.agents/skills` for Codex or Antigravity, or `/.claude/skills` for Claude Code. Keep the same `provider` value.

[Codex skills](https://developers.openai.com/codex/skills/) · [Claude Code skills](https://code.claude.com/docs/en/skills) · [Antigravity skills](https://antigravity.google/docs/skills/)

## 3. Install the animation skills

Choose **A or B**. Each command copies entire skill folders, including their instructions and supporting files.

### A. Install the eight animation skills used for the portrait

```bash
mkdir -p "$destination"
cp -R -n threejs-skills/skills/threejs-{animation,interaction,geometry,shaders,performance} "$destination/"
cp -R -n gsap-skills/skills/gsap-{core,timeline,performance} "$destination/"
```

### B. Install every skill from both animation repositories

```bash
mkdir -p "$destination"
cp -R -n threejs-skills/skills/threejs-* "$destination/"
cp -R -n gsap-skills/skills/gsap-* "$destination/"
```

The `-n` flag preserves existing files. Each skill should have its own folder, for example `threejs-animation/SKILL.md` inside your chosen destination.

## 4. Install Impeccable and Understand Anything

**Impeccable** provides a ready-made folder for each agent. Run this in the same terminal.

```bash
cp -R -n "impeccable/$provider/skills/impeccable" "$destination/"
```

For the full installation with supported hooks and subagents, use `npx impeccable install` with Node.js installed and select your agent. [Impeccable installation](https://github.com/pbakaus/impeccable#installation)

**Understand Anything** ships with supporting tools. Choose the installation for your agent.

- **Codex** on Linux or macOS. Run `bash Understand-Anything/install.sh codex` from the directory in step 1. On Windows, run `.\Understand-Anything\install.ps1` in PowerShell from the same directory and select Codex.
- **Claude Code**. Enter these commands inside Claude Code, one at a time.

  ```text
  /plugin marketplace add KnowifyLab/Understand-Anything
  /plugin install understand-anything
  ```

- **Antigravity**. Run this in a terminal with the Antigravity CLI installed.

  ```bash
  agy plugin install https://github.com/KnowifyLab/Understand-Anything/tree/main/understand-anything-plugin
  ```

[Understand Anything installation](https://github.com/KnowifyLab/Understand-Anything)

## 5. Which skills to use

| Repository | Skill | Use it for |
| --- | --- | --- |
| [Three.js](https://github.com/CloudAI-X/threejs-skills) | `threejs-animation` | Smooth motion, timing and coordinated head and body movement |
| Three.js | `threejs-interaction` | Cursor tracking and responsive pointer coordinates |
| Three.js | `threejs-geometry` | Mesh deformation, rotation pivots and joint placement |
| Three.js | `threejs-shaders` | GLSL deformation, eyelid masks and texture rendering |
| Three.js | `threejs-performance` | Frame rate, resource reuse and rendering costs |
| [GSAP](https://github.com/greensock/gsap-skills) | `gsap-core` | Tweens, easing and reduced motion |
| GSAP | `gsap-timeline` | Sequencing coordinated animations |
| GSAP | `gsap-performance` | Efficient updates and animation cleanup |
| [Understand Anything](https://github.com/KnowifyLab/Understand-Anything) | `understand` | Map the existing animation code before editing |
| [Impeccable](https://github.com/pbakaus/impeccable) | `impeccable` | Review motion quality and visual consistency |

## 6. Check and use the skills

Run `ls "$destination"/*/SKILL.md` to check the copied folders. Restart your agent, open your own project and send this prompt. Plugin skills can appear under a qualified name such as `understand-anything:understand`.

```text
List the installed skills you can access from this guide. Use understand
to inspect my animation code. Apply threejs-animation, threejs-interaction,
threejs-geometry, threejs-shaders and threejs-performance where relevant.
For GSAP sequences use gsap-core, gsap-timeline and gsap-performance.
Use impeccable to review the result.

Improve cursor tracking and coordinate the eyes, head, neck and shoulders.
Preserve the existing appearance. Test slow motion, rapid changes of
direction and reduced motion. Report which skills you used.
```

In Codex, type `$` to select an installed skill. In Claude Code, type `/` and search for the skill name. In Antigravity, mention the skill by name in your request.
