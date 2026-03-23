import type { FormSpec, QuestionSpec, SectionSpec } from "../../shared/contracts/forms.js";
import type { ValidatedQuestionRecord } from "../validation/types.js";

export type BuildFormSpecResult = {
  formSpec: FormSpec;
};

function toQuestionSpec(record: ValidatedQuestionRecord): QuestionSpec {
  return {
    text: record.questionText,
    description: record.questionDescription,
    type: record.questionType,
    options: [...record.options],
    required: record.required,
  };
}

export function buildFormSpec(records: ValidatedQuestionRecord[]): BuildFormSpecResult {
  if (records.length === 0) {
    return {
      formSpec: {
        title: "",
        description: "",
        sections: [],
      },
    };
  }

  const [firstRecord] = records;
  const sectionsByTitle = new Map<string, SectionSpec>();
  const sectionsInOrder: SectionSpec[] = [];

  for (const record of records) {
    let section = sectionsByTitle.get(record.sectionTitle);

    if (!section) {
      section = {
        title: record.sectionTitle,
        description: record.sectionDescription,
        questions: [],
      };

      sectionsByTitle.set(record.sectionTitle, section);
      sectionsInOrder.push(section);
    }

    section.questions.push(toQuestionSpec(record));
  }

  return {
    formSpec: {
      title: firstRecord.formTitle,
      description: firstRecord.formDescription,
      sections: sectionsInOrder,
    },
  };
}
