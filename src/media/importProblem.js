export class ImportProblem extends Error {
  constructor(message) {
    super(message);
    this.name = 'ImportProblem';
  }
}
