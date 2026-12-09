/**
 * Reset a player's password (there's no self-service reset in the game):
 *   npm run reset-password -- <username>
 *
 * Prompts for the new password without echoing it, so it doesn't end up in shell history.
 * Writes to whichever database DATABASE_URL points at (.env). Scores, guesses and badges are untouched.
 */
import readline from "readline";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth";

const MIN_PASSWORD_LENGTH = 8; // matches registration

// Prompts that don't echo what's typed. Lines are queued as they arrive, so input that comes in
// all at once (e.g. piped) isn't dropped between questions.
function hiddenPrompter() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const internal = rl as unknown as { _writeToOutput: (s: string) => void };
  const write = internal._writeToOutput.bind(rl);
  internal._writeToOutput = () => {}; // never echo typing; prompts are written directly below

  const lines: string[] = [];
  const waiting: ((line: string) => void)[] = [];
  rl.on("line", (line) => {
    const next = waiting.shift();
    if (next) next(line);
    else lines.push(line);
  });
  rl.on("close", () => waiting.splice(0).forEach((resolve) => resolve("")));

  return {
    ask(question: string): Promise<string> {
      write(question);
      return new Promise<string>((resolve) => {
        const queued = lines.shift();
        if (queued !== undefined) resolve(queued);
        else waiting.push(resolve);
      }).then((answer) => {
        process.stdout.write("\n");
        return answer;
      });
    },
    close: () => rl.close(),
  };
}

async function main() {
  const username = process.argv[2];
  if (!username) {
    console.error("Usage: npm run reset-password -- <username>");
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUnique({ where: { usernameKey: username.trim().toLowerCase() } });
    if (!user) {
      console.error(`No user called "${username}".`);
      process.exit(1);
    }

    const prompt = hiddenPrompter();
    const password = await prompt.ask(`New password for ${user.username}: `);
    const confirm = password.length >= MIN_PASSWORD_LENGTH ? await prompt.ask("Type it again: ") : "";
    prompt.close();

    if (password.length < MIN_PASSWORD_LENGTH) {
      console.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters. Nothing changed.`);
      process.exit(1);
    }
    if (confirm !== password) {
      console.error("Passwords don't match. Nothing changed.");
      process.exit(1);
    }

    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password) } });
    console.log(`Password reset for ${user.username}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
