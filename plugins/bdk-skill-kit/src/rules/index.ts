import type { Rule } from "../index.ts";
import { cliFront } from "./cli-front.ts";
import {
  absolutePaths,
  argumentsTypo,
  body,
  lineLimit,
  modelNames,
  portableSyntax,
  reasoningPrompts,
  wordLimit,
} from "./content.ts";
import {
  description,
  descriptionFrontLoaded,
  descriptionShape,
  fieldValues,
  fields,
  frontmatter,
  invocation,
  nameFormat,
  nameMatchesDir,
  requireModel,
  skillFileName,
} from "./frontmatter.ts";
import {
  blockAllowedTools,
  blockForm,
  bodyShape,
  forbiddenText,
  namespacedRefs,
  requiredFields,
} from "./policy.ts";
import { layout, referencesRule, uniqueNames, unusedFiles } from "./structure.ts";

/** The generic rule catalogue (README.md, "Contract"), in catalogue order. */
export const genericRules: Rule<object>[] = [
  frontmatter,
  nameFormat,
  nameMatchesDir,
  skillFileName,
  description,
  descriptionFrontLoaded,
  descriptionShape,
  fields,
  fieldValues,
  invocation,
  requireModel,
  body,
  lineLimit,
  wordLimit,
  absolutePaths,
  modelNames,
  reasoningPrompts,
  argumentsTypo,
  portableSyntax,
  referencesRule,
  unusedFiles,
  layout,
  uniqueNames,
  cliFront,
  blockForm,
  blockAllowedTools,
  forbiddenText,
  requiredFields,
  bodyShape,
  namespacedRefs,
];
