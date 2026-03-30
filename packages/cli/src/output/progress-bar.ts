/**
 * Single-line stderr progress bar using carriage return (no extra dependencies).
 */

const BAR_WIDTH = 30;

export class ProgressBar {
  private readonly label: string;
  private readonly total: number;

  constructor(label: string, total: number) {
    this.label = label;
    this.total = total;
  }

  update(completed: number): void {
    const done = Math.max(0, Math.min(completed, this.total));
    const filled =
      this.total === 0 ? 0 : Math.floor((BAR_WIDTH * done) / this.total);
    const empty = BAR_WIDTH - filled;
    const bar = "█".repeat(filled) + "░".repeat(empty);
    const line = `${this.label}  ${bar}  ${done}/${this.total}`;
    process.stderr.write(`\r${line}`);
  }

  finish(): void {
    this.update(this.total);
    process.stderr.write("\n");
  }
}
