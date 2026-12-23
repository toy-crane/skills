export const steps = ['request', 'accept', 'walk', 'report', 'confirm'];

export const nextStep = (step) => steps[steps.indexOf(step) + 1];
