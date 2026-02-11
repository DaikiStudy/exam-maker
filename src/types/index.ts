export interface Choice {
  label: string;
  text: string;
}

export interface Question {
  id: string;
  number: number;
  text: string;
  choices: Choice[];
  contributor: string;
  enteredBy: string;
}
