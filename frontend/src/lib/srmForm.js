// Laman ng BRD form. Dito lang mag-edit; sabay na magbabago ang online form at ang printout.
const t = (k, label, hint) => ({ k, label, hint, type: "text" });
const a = (k, label, hint) => ({ k, label, hint, type: "area" });
const r = (k, label, options) => ({ k, label, options, type: "radio" });
const c = (k, label, options) => ({ k, label, options, type: "checks" });
const rows = (k, label, min, cols, hint) => ({ k, label, min, cols, hint, type: "rows" });
const req = (f) => ({ ...f, required: true }); // may (*) at kailangang sagutan
const auto = (f) => ({ ...f, auto: true }); // galing sa account, hindi tina-type
const suggest = (f) => ({ ...f, suggest: true }); // may mapipiling pangalan mula sa accounts
const HML = ["High", "Medium", "Low"];

export const SECTIONS = [
  { id: "details", title: "Document details", intro: "Name your request.", fields: [
    req(t("title", "Request / project title", "Proposed system, module, or enhancement name")), t("version", "Document version"), t("date", "Date prepared"), auto(t("prepared_by", "Prepared by", "Automatic from your account"))] },
  { id: "1", title: "About your request", intro: "Tell us what you are asking for.", fields: [
    req(r("type", "Request type", ["New System", "New Module", "New Page", "New Feature / Enhancement", "Change to Existing System", "Other"])),
    t("type_other", "If Other, please specify"), t("existing", "Name of existing system (if this is a change or enhancement)"),
    a("users", "Who will use or be affected by this request?", "List offices, teams, or types of users."),
    a("target", "When do you need it, if there is a target date?", "Explain why that date is important. This is a requested date, not a confirmed delivery date."),
    req(r("urgency", "How urgent is the request?", HML)), a("urgency_why", "Why did you choose this urgency?", "Describe the effect on your department's work if the request is delayed."),
    req(a("summary", "Briefly describe what you are requesting.", "In 3–5 sentences, explain what you want it to help your department do."))] },
  { id: "2", title: "Current situation and reason for the request", intro: "Help us understand how the work is done today and what needs to improve.", fields: [
    a("today", "2.1 How is this task handled today?", "Steps and tools used: paper forms, spreadsheets, email, or another system."), req(a("problem", "2.2 What problem are you experiencing?", "Repeated encoding, delays, missing records, errors, too much manual work. Give an example.")), a("why", "2.3 Why is a change needed?", "What may happen if the problem continues?")] },
  { id: "3", title: "Expected results and benefits", intro: "What should improve once the request is completed?", fields: [
    rows("results", "Expected results", 3, [a("result", "Expected result", "What should become faster, easier, more accurate, or easier to monitor?"), a("measure", "How will you know it improved?")])] },
  { id: "4", title: "What should be included?", fields: [
    a("included", "4.1 What tasks, users, or activities should the request cover?"), a("excluded", "4.2 Is there anything that should NOT be included?", "If none, write “None known.”"), a("involved", "4.3 Are other systems, offices, or approval steps involved?", "If none, write “None known.”")] },
  { id: "5", title: "People who will use or be involved", intro: "List the main groups and what each needs to do.", fields: [
    rows("people", "Users / offices", 3, [t("user", "User / Office"), t("role", "What is their role?"), t("can", "What should they be able to do?")])] },
  { id: "6", title: "How the process works", intro: "Describe each step from beginning to end. You may bring a flowchart instead.", fields: [
    rows("current", "6.1 Current process", 4, [t("who", "Who does it?"), t("what", "What happens?"), t("form", "Form / record used")]),
    rows("desired", "6.2 Desired process", 4, [t("who", "Who will do it?"), t("what", "What should happen?")])] },
  { id: "7", title: "What should the system allow users to do?", intro: "List each function separately. Must = needed to work; Should = important, may be added later; Could = nice to have.", fields: [
    rows("functions", "Functions", 3, [a("fn", "Function", "Start with “The system should allow [user] to…”"), t("who", "Who needs this?"), r("priority", "Priority", ["Must", "Should", "Could"]), a("why", "Why is this function needed?")])] },
  { id: "8", title: "Rules and approvals", intro: "Who may submit, who checks, who approves, required documents, when a request is returned.", fields: [
    rows("rules", "Rules / approvals", 3, [a("rule", "Rule / approval", "Describe the rule and the responsible person or office.")])] },
  { id: "9", title: "Information, forms, and reports", intro: "Do not write actual patient details, passwords, or other confidential information.", fields: [
    rows("info", "9.1 Information to be entered, viewed, or updated", 3, [a("item", "Information item", "What is needed, and who provides or uses it?"), r("sensitive", "Confidential or sensitive?", ["Yes", "No", "Not sure"])]),
    rows("reports", "9.2 Reports, lists, or outputs", 2, [a("report", "Report / output", "What it shows, who uses it, and how often.")]),
    c("samples", "9.3 Attachments provided", ["Form / Template", "Report / Spreadsheet", "Screenshot", "Other", "None available"])] },
  { id: "10", title: "How should the solution operate?", intro: "Answer what you know. IT will assess the technical details.", fields: [
    a("access", "Who should be allowed to use it?", "Who may view, add, edit, approve, or print?"), a("availability", "When should it be available?", "Office hours, shifts, or 24/7?"), a("ease", "Ease of use", "Language, device, or accessibility needs?"), a("privacy", "Privacy and confidentiality", "Describe the type of confidential information only."), a("notify", "Notifications", "Email or system notifications? For which events?"), a("history", "Record history", "Should users see who changed or approved a record, and when?"), a("volume", "Expected volume", "Approximate number of users or transactions."), a("other_needs", "Other needs")] },
  { id: "11", title: "Assumptions, limitations, and possible risks", intro: "It is okay if unsure; write “To be confirmed.”", fields: [
    a("assumptions", "11.1 Assumptions", "Staff, records, existing procedures you expect."), a("limits", "11.2 Limitations", "Deadlines, staffing, policy, equipment, connectivity."), a("risks", "11.3 Possible risks", "What could go wrong, and what could help prevent it?")] },
  { id: "12", title: "How will your department check that it meets the need?", fields: [
    rows("checks", "Checks", 3, [a("check", "Check", "What should the system successfully do?"), r("method", "How can this be checked?", ["Demonstration", "Test", "Report review", "Other"])])] },
  { id: "13", title: "Supporting documents", intro: "Tick what you will attach to the printed copy. Mask confidential information.", fields: [
    c("docs", "Supporting documents", ["Current process flow / workflow", "Proposed process flow / workflow", "Sample forms or templates", "Sample reports or spreadsheets", "Screenshots of the current system or issue", "Department policy, memorandum, or reference", "Other", "No supporting documents available at this time"]), a("docs_notes", "Attachment notes", "File names and what each one shows.")] },
  { id: "14", title: "Department review and endorsement", intro: "Signatures are written on the printed copy. Endorsement does not mean final approval.", fields: [
    auto(t("sign_prepared", "Prepared by: name", "Automatic from your account")), suggest(t("sign_head", "Department Head: name", "Type to pick from your department's accounts"))] },
  { id: "16", title: "Final checklist before submission", fields: [
    req(c("checklist", "Please check each item", ["I explained what my department is requesting.", "I described the current problem and why a change is needed.", "I listed the expected results and the functions users need.", "I identified the users, process, information, reports, and approval rules where applicable.", "I attached available supporting documents or indicated that none are available.", "The Department Head reviewed / endorsed the request.", "I removed or masked confidential information from all attachments."]))] },
];

export const IT_SECTION = { id: "15", title: "IT Department use only", fields: [
  t("received", "Date received"), r("completeness", "Submission completeness", ["Complete", "Incomplete", "For clarification"]), a("findings", "Initial assessment / findings"),
  r("feasibility", "Technical feasibility", ["Feasible", "Feasible with conditions", "Not feasible", "For further study"]), a("affected", "Related / affected systems"),
  r("complexity", "Estimated complexity", ["Low", "Medium", "High", "To be determined"]), a("resources", "Resource / dependency considerations"), r("priority", "Recommended priority", HML),
  r("recommendation", "Evaluation recommendation", ["Recommend for approval", "Return for revision", "Defer", "Not recommended"]),
  auto(t("evaluator", "Evaluator / date", "Automatic from the account that saves the review")), auto(t("approver", "ICT Head / authorized approver", "Automatic from the account that makes the decision")), a("remarks", "Final remarks / conditions")] };
