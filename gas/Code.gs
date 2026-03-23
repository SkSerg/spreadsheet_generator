function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function buildResult_(status, summary, warnings, extraFields) {
  var result = {
    status: status,
    warnings: warnings || [],
    summary: summary,
  };

  if (extraFields) {
    Object.keys(extraFields).forEach(function(key) {
      if (typeof extraFields[key] !== "undefined") {
        result[key] = extraFields[key];
      }
    });
  }

  return result;
}

function failureResponse_(summary, warnings) {
  return {
    ok: false,
    result: buildResult_("failure", summary, warnings || []),
  };
}

function parseRequest_(event) {
  if (!event || !event.postData || !event.postData.contents) {
    throw new Error("Request body is required.");
  }

  try {
    return JSON.parse(event.postData.contents);
  } catch (error) {
    throw new Error("Request body is not valid JSON.");
  }
}

function normalizeString_(value, fieldName) {
  if (typeof value !== "string") {
    throw new Error(fieldName + " must be a string.");
  }

  return value.trim();
}

function normalizeQuestion_(question, sectionIndex, questionIndex) {
  if (!question || typeof question !== "object") {
    throw new Error("Section " + (sectionIndex + 1) + " question " + (questionIndex + 1) + " must be an object.");
  }

  var type = normalizeString_(question.type, "Question type");
  if (type !== "single" && type !== "multi") {
    throw new Error("Unsupported question type: " + type);
  }

  if (!Array.isArray(question.options) || question.options.length === 0) {
    throw new Error("Section " + (sectionIndex + 1) + " question " + (questionIndex + 1) + " must include at least one option.");
  }

  return {
    text: normalizeString_(question.text, "Question text"),
    description: typeof question.description === "string" ? question.description.trim() : "",
    type: type,
    options: question.options.map(function(option, optionIndex) {
      var normalizedOption = normalizeString_(option, "Question option");
      if (normalizedOption.length === 0) {
        throw new Error(
          "Section " + (sectionIndex + 1) + " question " + (questionIndex + 1) + " option " + (optionIndex + 1) + " cannot be empty.",
        );
      }
      return normalizedOption;
    }),
    required: Boolean(question.required),
  };
}

function normalizeSection_(section, sectionIndex) {
  if (!section || typeof section !== "object") {
    throw new Error("Section " + (sectionIndex + 1) + " must be an object.");
  }

  if (!Array.isArray(section.questions) || section.questions.length === 0) {
    throw new Error("Section " + (sectionIndex + 1) + " must include at least one question.");
  }

  return {
    title: normalizeString_(section.title, "Section title"),
    description: typeof section.description === "string" ? section.description.trim() : "",
    questions: section.questions.map(function(question, questionIndex) {
      return normalizeQuestion_(question, sectionIndex, questionIndex);
    }),
  };
}

function normalizeFormSpec_(formSpec) {
  if (!formSpec || typeof formSpec !== "object") {
    throw new Error("`formSpec` must be an object.");
  }

  if (!Array.isArray(formSpec.sections) || formSpec.sections.length === 0) {
    throw new Error("`formSpec.sections` must contain at least one section.");
  }

  return {
    title: normalizeString_(formSpec.title, "Form title"),
    description: typeof formSpec.description === "string" ? formSpec.description.trim() : "",
    sections: formSpec.sections.map(function(section, sectionIndex) {
      return normalizeSection_(section, sectionIndex);
    }),
  };
}

function buildChoices_(item, options) {
  return options.map(function(option) {
    return item.createChoice(option);
  });
}

function addQuestionToForm_(form, question, sectionTitle) {
  var item;

  if (question.type === "single") {
    item = form.addMultipleChoiceItem();
  } else if (question.type === "multi") {
    item = form.addCheckboxItem();
  } else {
    throw new Error("Unsupported question type: " + question.type);
  }

  try {
    item.setTitle(question.text);
    if (question.description) {
      item.setHelpText(question.description);
    }
    item.setChoices(buildChoices_(item, question.options));
    item.showOtherOption(true);
    item.setRequired(Boolean(question.required));
  } catch (error) {
    throw new Error(
      "Failed to add question '" + question.text + "' in section '" + sectionTitle + "': " + error.message,
    );
  }
}

function appendSectionsAndQuestions_(form, formSpec) {
  form.setTitle(formSpec.title);
  form.setDescription(formSpec.description || "");

  formSpec.sections.forEach(function(section, sectionIndex) {
    if (sectionIndex > 0) {
      var pageBreak = form.addPageBreakItem();
      pageBreak.setTitle(section.title);
      if (section.description) {
        pageBreak.setHelpText(section.description);
      }
    }

    section.questions.forEach(function(question) {
      addQuestionToForm_(form, question, section.title);
    });
  });
}

function clearFormItems_(form) {
  var items = form.getItems();

  for (var index = items.length - 1; index >= 0; index -= 1) {
    form.deleteItem(items[index]);
  }
}

function safeGetResponderUrl_(form, warnings) {
  try {
    var responderUrl = form.getPublishedUrl();
    if (typeof responderUrl !== "string" || responderUrl.length === 0) {
      warnings.push("Responder URL could not be resolved from Google Forms.");
      return undefined;
    }
    return responderUrl;
  } catch (error) {
    warnings.push("Responder URL could not be resolved from Google Forms.");
    return undefined;
  }
}

function successResponse_(form, summary, warnings) {
  var responderUrl = safeGetResponderUrl_(form, warnings);
  var status = warnings.length > 0 ? "partial_success" : "success";

  return {
    ok: true,
    result: buildResult_(status, summary, warnings, {
      formId: form.getId(),
      editUrl: form.getEditUrl(),
      responderUrl: responderUrl,
    }),
  };
}

function createForm_(request) {
  var normalizedFormSpec = normalizeFormSpec_(request.formSpec);
  var form;
  var warnings = [];

  try {
    form = FormApp.create(normalizedFormSpec.title);
  } catch (error) {
    return failureResponse_("Google Forms could not create a new form: " + error.message, []);
  }

  try {
    appendSectionsAndQuestions_(form, normalizedFormSpec);
  } catch (error) {
    return failureResponse_("Google Forms could not populate the new form: " + error.message, []);
  }

  return successResponse_(
    form,
    "Created Google Form from validated form specification.",
    warnings,
  );
}

function rebuildForm_(request) {
  var normalizedFormId = normalizeString_(request.existingFormId || "", "Existing form ID");
  var normalizedFormSpec = normalizeFormSpec_(request.formSpec);
  var form;
  var warnings = [];

  if (normalizedFormId.length === 0) {
    return failureResponse_("`existingFormId` is required for rebuild operations.", []);
  }

  try {
    form = FormApp.openById(normalizedFormId);
  } catch (error) {
    return failureResponse_("Google Forms could not open the existing form: " + error.message, []);
  }

  try {
    clearFormItems_(form);
  } catch (error) {
    return failureResponse_("Google Forms could not clear the existing form before rebuild: " + error.message, []);
  }

  try {
    appendSectionsAndQuestions_(form, normalizedFormSpec);
  } catch (error) {
    return failureResponse_("Google Forms could not repopulate the existing form: " + error.message, []);
  }

  return successResponse_(
    form,
    "Rebuilt existing Google Form from validated form specification.",
    warnings,
  );
}

function doGet() {
  return jsonResponse_({
    ok: true,
    result: buildResult_(
      "success",
      "Google Apps Script Web App is reachable. Use POST to create or rebuild Google Forms.",
      [],
    ),
  });
}

function doPost(e) {
  try {
    var request = parseRequest_(e);

    if (!request.operation || !request.formSpec) {
      return jsonResponse_(failureResponse_("`operation` and `formSpec` are required.", []));
    }

    if (request.operation === "create") {
      return jsonResponse_(createForm_(request));
    }

    if (request.operation === "rebuild") {
      return jsonResponse_(rebuildForm_(request));
    }

    return jsonResponse_(failureResponse_("Unsupported generation operation.", []));
  } catch (error) {
    return jsonResponse_(failureResponse_(
      error && error.message ? error.message : "Unknown Google Apps Script error.",
      [],
    ));
  }
}
