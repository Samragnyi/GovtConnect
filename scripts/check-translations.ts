import {
  checkTranslationCompleteness,
  formatCompletenessReport,
} from "../src/lib/locales/completeness-checker";

const report = checkTranslationCompleteness();
console.log(formatCompletenessReport(report));

if (!report.passed) {
  process.exit(1);
}
