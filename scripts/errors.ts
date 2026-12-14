import {Schema} from 'effect';

export class GeneratorError extends Schema.TaggedError<GeneratorError>()('GeneratorError', {
  message: Schema.String,
}) {}
