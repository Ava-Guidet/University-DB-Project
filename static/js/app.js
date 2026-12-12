(function () {
  "use strict";

  const APP_STYLES = `
    #university-app {
      font-family: "Segoe UI", Helvetica, Arial, sans-serif;
      max-width: 1100px;
      margin: 0 auto;
      padding: 1.5rem 1.25rem 3rem;
      color: #1c2430;
      line-height: 1.45;
    }
    #university-app h1 { margin: 0 0 0.25rem; font-size: 1.8rem; }
    #university-app h2 { margin: 0 0 0.35rem; font-size: 1.35rem; }
    #university-app h3 { margin: 0 0 0.5rem; font-size: 1.05rem; }
    #university-app .subtitle,
    #university-app .hint,
    #university-app .result-count,
    #university-app .loading { color: #52606d; }
    #university-app .hint { margin-top: 0; }
    #university-app nav {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin: 1rem 0;
    }
    #university-app button,
    #university-app input,
    #university-app select,
    #university-app textarea {
      font: inherit;
      color: inherit;
    }
    #university-app button {
      padding: 0.4rem 0.75rem;
      border: 1px solid #9aabbd;
      border-radius: 4px;
      background: #fff;
      cursor: pointer;
    }
    #university-app button:disabled { opacity: 0.6; cursor: not-allowed; }
    #university-app nav button[aria-current="page"] {
      background: #1f4e79;
      border-color: #1f4e79;
      color: #fff;
    }
    #university-app input,
    #university-app select,
    #university-app textarea {
      padding: 0.35rem 0.5rem;
      border: 1px solid #9aabbd;
      border-radius: 4px;
      min-width: 12rem;
      max-width: 100%;
      background: #fff;
    }
    #university-app textarea { min-width: min(100%, 24rem); }
    #university-app button:focus-visible,
    #university-app input:focus-visible,
    #university-app select:focus-visible,
    #university-app textarea:focus-visible {
      outline: 2px solid #1f4e79;
      outline-offset: 2px;
    }
    #university-app .notice {
      padding: 0.75rem 1rem;
      margin: 0.75rem 0;
      border-radius: 4px;
    }
    #university-app .notice-success { background: #e5f6ea; color: #146c2e; }
    #university-app .notice-error { background: #fdecea; color: #9b1c1c; }
    #university-app .record-form,
    #university-app .toolbar,
    #university-app .form-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem 1rem;
      align-items: flex-end;
      margin: 0.75rem 0 1rem;
    }
    #university-app .field { display: flex; flex-direction: column; gap: 0.25rem; }
    #university-app .field-wide { flex-basis: 100%; }
    #university-app .details {
      display: grid;
      grid-template-columns: 8rem 1fr;
      gap: 0.35rem 1rem;
      margin: 0 0 0.75rem;
    }
    #university-app .details dt { font-weight: 600; }
    #university-app .details dd { margin: 0; }
    #university-app .detail-panel {
      margin: 1rem 0;
      padding: 0.75rem 1rem;
      background: #f7f9fb;
      border: 1px solid #d5dee8;
      border-radius: 4px;
    }
    #university-app table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 0.5rem;
    }
    #university-app th,
    #university-app td {
      border: 1px solid #c5ced8;
      padding: 0.45rem 0.6rem;
      text-align: left;
      vertical-align: top;
      word-break: break-word;
    }
    #university-app th { background: #eef3f8; }
    #university-app tr.selected td { background: #f3f7fb; }
    #university-app .empty-message { color: #52606d; font-style: italic; }
    #university-app .actions { white-space: nowrap; }
    #university-app .btn-danger { margin-left: 0.15rem; }
  `;

  let notification = null;
  let fieldSequence = 0;

  const TEMPLATE_PAGES = new Set([
    "dashboard",
    "students",
    "departments",
    "courses",
    "instructors",
  ]);

  function init() {
    const page = document.body && document.body.dataset.page;
    if (TEMPLATE_PAGES.has(page)) {
      initTemplatePage(page);
      return;
    }

    addDefaultStyles();
    if (!document.title) document.title = "University Records System";

    const root = mountRoot();
    const header = el("header", "app-header");
    header.append(
      el("h1", null, "University Records System"),
      el("p", "subtitle", "Manage students, departments, courses, instructors, sections, and enrollments.")
    );

    const nav = el("nav", "app-nav");
    nav.setAttribute("aria-label", "Primary");
    const pages = [
      ["students", "Students"],
      ["departments", "Departments"],
      ["courses", "Courses"],
      ["instructors", "Instructors"],
      ["sections", "Sections"],
      ["enrollments", "Enrollments"],
      ["reports", "Reports"],
    ];
    const views = {
      students: renderStudents,
      departments: renderDepartments,
      courses: renderCourses,
      instructors: renderInstructors,
      sections: renderSections,
      enrollments: renderEnrollments,
      reports: renderReports,
    };

    notification = el("div", "notice");
    notification.id = "notification";
    notification.hidden = true;

    const main = el("main");
    main.id = "main-content";

    let activeController = null;

    function showView(name) {
      if (activeController) activeController.abort();
      activeController = new AbortController();
      clearMessage();
      clearNode(main);
      nav.querySelectorAll("button").forEach((button) => {
        const active = button.dataset.view === name;
        if (active) button.setAttribute("aria-current", "page");
        else button.removeAttribute("aria-current");
      });
      main.appendChild(views[name](activeController.signal));
    }

    pages.forEach(([name, label]) => {
      const button = makeButton(label, "button", "btn");
      button.dataset.view = name;
      button.addEventListener("click", () => showView(name));
      nav.appendChild(button);
    });

    root.append(header, nav, notification, main);
    showView("students");
  }

  function mountRoot() {
    let root = document.getElementById("university-app") || document.getElementById("app");
    if (!root) {
      root = document.createElement("div");
      document.body.appendChild(root);
    }
    root.id = "university-app";
    clearNode(root);
    return root;
  }

  function addDefaultStyles() {
    if (document.getElementById("university-app-styles")) return;
    const style = document.createElement("style");
    style.id = "university-app-styles";
    style.textContent = APP_STYLES;
    document.head.appendChild(style);
  }

// API

  function apiError(message, status) {
    const error = new Error(message);
    error.name = "ApiError";
    error.status = status;
    return error;
  }

  function isAbort(error) {
    return Boolean(error) && error.name === "AbortError";
  }

  function isApiError(error) {
    return Boolean(error) && error.name === "ApiError";
  }

  async function readResponseBody(response) {
    const text = await response.text();
    if (!text.trim()) return null;
    try {
      return JSON.parse(text);
    } catch (error) {
      if (!response.ok) {
        throw apiError(`Request failed (${response.status}).`, response.status);
      }
      throw apiError("The server returned invalid JSON.", response.status);
    }
  }

  async function apiRequest(method, url, body, signal) {
    const options = {
      method,
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal,
    };
    if (body !== undefined) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }

    let response;
    try {
      response = await fetch(url, options);
    } catch (error) {
      if (isAbort(error)) throw error;
      throw apiError("Could not reach the server. Make sure the Flask app is running.");
    }

    const data = await readResponseBody(response);
    if (!response.ok) {
      const message = data && typeof data.error === "string"
        ? data.error
        : `Request failed (${response.status}).`;
      throw apiError(message, response.status);
    }
    return data;
  }

  function apiGet(url, signal) {
    return apiRequest("GET", url, undefined, signal);
  }

  function apiPost(url, body, signal) {
    return apiRequest("POST", url, body, signal);
  }

  function apiPut(url, body, signal) {
    return apiRequest("PUT", url, body, signal);
  }

  function apiDelete(url, signal) {
    return apiRequest("DELETE", url, undefined, signal);
  }

  function asList(data) {
    return Array.isArray(data) ? data : [];
  }

  function pathSegment(value) {
    return encodeURIComponent(String(value));
  }

  function studentUrl(id) {
    return `/api/students/${id}`;
  }

  function departmentUrl(name) {
    return `/api/departments/${pathSegment(name)}`;
  }

  function courseUrl(departmentName, number) {
    return `/api/courses/${pathSegment(departmentName)}/${number}`;
  }

  function sectionStudentsUrl(section) {
    return `/api/sections/${pathSegment(section.departmentName)}/${section.courseNumber}/${section.id}/students`;
  }

  function enrollmentUrl(section, studentId) {
    return `/api/enrollments/${pathSegment(section.departmentName)}/${section.courseNumber}/${section.id}/${studentId}`;
  }

// Messages, loading, and small utilities

  function showMessage(text, type) {
    if (!notification) return;
    notification.hidden = false;
    notification.textContent = text;
    notification.className = type === "error" ? "notice notice-error" : "notice notice-success";
    notification.setAttribute("role", type === "error" ? "alert" : "status");
  }

  function clearMessage() {
    if (!notification) return;
    notification.hidden = true;
    notification.textContent = "";
    notification.className = "notice";
    notification.removeAttribute("role");
  }

  function handleError(error, options) {
    if (isAbort(error)) return;
    const settings = options || {};
    if (settings.action === "delete" && isApiError(error) && error.status === 409) {
      const noun = settings.noun || "record";
      showMessage(
        `This ${noun} cannot be deleted because other records still reference it. ${error.message}`,
        "error"
      );
      return;
    }
    if (isApiError(error) && error.message) {
      showMessage(error.message, "error");
      return;
    }
    showMessage("Something went wrong. Please try again.", "error");
  }

  async function refreshAfterChange(successMessage, reload, signal) {
    try {
      await reload();
    } catch (error) {
      if (isAbort(error)) return;
      const detail = error && error.message ? error.message : "Please try again.";
      showMessage(`${successMessage} The table could not be refreshed. ${detail}`, "error");
      return;
    }
    if (signal.aborted) return;
    showMessage(successMessage, "success");
  }

  function createStatus(statusNode, busyNode) {
    let count = 0;
    return {
      start() {
        count += 1;
        statusNode.hidden = false;
        statusNode.textContent = "Loading...";
        if (busyNode) busyNode.setAttribute("aria-busy", "true");
        let closed = false;
        return function finish() {
          if (closed) return;
          closed = true;
          count = Math.max(0, count - 1);
          if (count === 0) {
            statusNode.hidden = true;
            statusNode.textContent = "";
            if (busyNode) busyNode.setAttribute("aria-busy", "false");
          }
        };
      },
    };
  }

  function createRequestGate() {
    let current = 0;
    return function beginRequest() {
      current += 1;
      const id = current;
      return function isCurrent() {
        return id === current;
      };
    };
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function makeButton(text, type, className, onClick) {
    const button = el("button", className || "btn", text);
    button.type = type || "button";
    if (onClick) button.addEventListener("click", onClick);
    return button;
  }

  function actionButton(text, className, ariaLabel, onClick) {
    const button = makeButton(text, "button", className, onClick);
    button.setAttribute("aria-label", ariaLabel);
    return button;
  }

  function field(labelText, control, wide) {
    fieldSequence += 1;
    if (!control.id) control.id = `field-${fieldSequence}`;
    const wrapper = el("div", wide ? "field field-wide" : "field");
    const label = el("label", null, labelText);
    label.htmlFor = control.id;
    wrapper.append(label, control);
    return wrapper;
  }

  function textControl(type, options) {
    const settings = options || {};
    const control = document.createElement(
      settings.kind === "textarea" ? "textarea" : settings.kind === "select" ? "select" : "input"
    );
    if (control.tagName === "INPUT") {
      control.type = type || "text";
      if (settings.min != null) control.min = String(settings.min);
      if (settings.max != null) control.max = String(settings.max);
      if (settings.step) control.step = String(settings.step);
      if (settings.inputMode) control.inputMode = settings.inputMode;
    }
    if (settings.maxLength) control.maxLength = settings.maxLength;
    if (settings.placeholder) control.placeholder = settings.placeholder;
    if (settings.rows && control.tagName === "TEXTAREA") control.rows = settings.rows;
    return control;
  }

  function createForm() {
    const form = el("form", "record-form");
    form.noValidate = true;
    form.autocomplete = "off";
    form.addEventListener("input", (event) => {
      const target = event.target;
      if (target && target.removeAttribute) target.removeAttribute("aria-invalid");
    });
    return form;
  }

  function bindSubmit(form, handler) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      handler();
    });
  }

  function fillSelect(select, items, placeholder) {
    const current = select.value;
    clearNode(select);
    if (placeholder != null) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = placeholder;
      select.appendChild(option);
    }
    items.forEach((item) => {
      const option = document.createElement("option");
      option.value = String(item.value);
      option.textContent = item.label;
      select.appendChild(option);
    });
    const stillThere = Array.from(select.options).some((option) => option.value === current);
    if (stillThere) select.value = current;
  }

  function ensureOption(select, value, label) {
    const stored = String(value);
    const existing = Array.from(select.options).some((option) => option.value === stored);
    if (!existing) {
      const option = document.createElement("option");
      option.value = stored;
      option.textContent = label == null ? stored : String(label);
      select.appendChild(option);
    }
    select.value = stored;
  }

  function groupBy(rows, key) {
    const map = new Map();
    rows.forEach((row) => {
      const id = String(row[key]);
      if (!map.has(id)) map.set(id, []);
      map.get(id).push(row);
    });
    return map;
  }

  function fillChoices(container, items, selected) {
    if (!container) return;
    clearNode(container);
    if (!items.length) {
      container.appendChild(el("p", "hint", "None are available yet."));
      return;
    }
    items.forEach((item) => {
      const label = document.createElement("label");
      label.className = "choice";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = String(item.value);
      input.checked = selected.has(String(item.value));
      label.append(input, document.createTextNode(` ${item.label}`));
      container.appendChild(label);
    });
  }

  function checkedValues(container) {
    if (!container) return [];
    return Array.from(container.querySelectorAll("input:checked")).map((input) => input.value);
  }

  function renderLinkList(container, rows, emptyText, hrefFor, labelFor) {
    if (!container) return;
    clearNode(container);
    if (!rows.length) {
      container.appendChild(el("p", "empty-message", emptyText));
      return;
    }
    const list = el("ul", "plain-list");
    rows.forEach((row) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.className = "text-link";
      link.href = hrefFor(row);
      link.textContent = labelFor(row);
      item.appendChild(link);
      list.appendChild(item);
    });
    container.appendChild(list);
  }

  function courseHash(departmentName, number) {
    return `#course::${encodeURIComponent(departmentName)}::${number}`;
  }

  function readCourseHash() {
    const raw = location.hash;
    if (!raw.startsWith("#course::")) return null;
    const body = raw.slice("#course::".length);
    const split = body.lastIndexOf("::");
    if (split < 0) return null;
    const number = Number(decodeURIComponent(body.slice(split + 2)));
    if (!Number.isInteger(number)) return null;
    return {
      departmentName: decodeURIComponent(body.slice(0, split)),
      number,
    };
  }

  function sectionLabelText(section) {
    const title = section.courseTitle ? ` · ${section.courseTitle}` : "";
    const id = section.sectionId ?? section.id;
    return `${section.departmentName} ${section.courseNumber}-${id}${title} · ${section.semester} ${section.year}`;
  }

  function buildTable(columns, withActions, label) {
    const table = el("table", "data-table");
    if (label) table.setAttribute("aria-label", label);
    const headRow = document.createElement("tr");
    columns.forEach((column) => {
      const header = el("th", null, column.label);
      header.scope = "col";
      headRow.appendChild(header);
    });
    if (withActions) {
      const header = el("th", null, "Actions");
      header.scope = "col";
      headRow.appendChild(header);
    }
    const thead = document.createElement("thead");
    thead.appendChild(headRow);
    const tbody = document.createElement("tbody");
    table.append(thead, tbody);
    return { table, tbody };
  }

  function fillTable(tbody, columns, rows, emptyMessage, actionsForRow, rowClassName, rowAttributes) {
    clearNode(tbody);
    const columnCount = columns.length + (actionsForRow ? 1 : 0);
    if (rows.length === 0) {
      const row = document.createElement("tr");
      const cell = el("td", "empty-message", emptyMessage);
      cell.colSpan = columnCount;
      row.appendChild(cell);
      tbody.appendChild(row);
      return;
    }

    rows.forEach((row) => {
      const tr = document.createElement("tr");
      if (rowClassName) {
        const className = rowClassName(row);
        if (className) tr.className = className;
      }
      if (typeof rowAttributes === "function") {
        const attrs = rowAttributes(row) || {};
        Object.keys(attrs).forEach((key) => {
          if (attrs[key] != null) tr.setAttribute(key, String(attrs[key]));
        });
      }
      columns.forEach((column) => {
        const raw = typeof column.value === "function" ? column.value(row) : row[column.key];
        if (typeof column.render === "function") {
          const cell = el("td", column.className || null);
          column.render(cell, raw, row);
          tr.appendChild(cell);
          return;
        }
        const text = column.format ? column.format(raw, row) : displayValue(raw);
        tr.appendChild(el("td", column.className || null, text));
      });
      if (actionsForRow) {
        const cell = el("td", "actions");
        actionsForRow(row).forEach((button, index) => {
          if (index > 0) cell.appendChild(document.createTextNode(" "));
          cell.appendChild(button);
        });
        tr.appendChild(cell);
      }
      tbody.appendChild(tr);
    });
  }

  function renderRecordsTable(columns, rows, emptyMessage, label) {
    const built = buildTable(columns, false, label);
    fillTable(built.tbody, columns, rows, emptyMessage, null);
    return built.table;
  }

  function loadingLine() {
    const line = el("p", "loading");
    line.hidden = true;
    line.setAttribute("role", "status");
    line.setAttribute("aria-live", "polite");
    return line;
  }

  function displayValue(value) {
    if (value === null || value === undefined || value === "") return "—";
    return String(value);
  }

  function formatGpa(value) {
    if (value === null || value === undefined || value === "") return "—";
    const number = Number(value);
    if (Number.isNaN(number)) return "—";
    return number.toFixed(2);
  }

  function plural(count, noun) {
    return `${count} ${noun}${count === 1 ? "" : "s"}`;
  }

  function matchesQuery(values, query) {
    return values.some((value) => String(value ?? "").toLowerCase().includes(query));
  }

  function sectionLabel(section) {
    return `${section.departmentName} ${section.courseNumber}, section ${section.id} (${section.semester} ${section.year})`;
  }

  function sameSection(left, right) {
    return Boolean(left) && Boolean(right)
      && left.departmentName === right.departmentName
      && Number(left.courseNumber) === Number(right.courseNumber)
      && Number(left.id) === Number(right.id);
  }

  function selectedByIndex(select, records) {
    if (select.value === "") return null;
    const index = Number(select.value);
    if (!Number.isInteger(index) || index < 0 || index >= records.length) return null;
    return records[index];
  }

// Validation

  function clearInvalid(form) {
    form.querySelectorAll("[aria-invalid]").forEach((control) => {
      control.removeAttribute("aria-invalid");
    });
  }

  function invalid(control, message) {
    control.setAttribute("aria-invalid", "true");
    if (!control.disabled) control.focus();
    showMessage(message, "error");
    return null;
  }

  function readRequiredText(control, label) {
    const value = control.value.trim();
    if (!value) return invalid(control, `${label} is required.`);
    return value;
  }

  function readInteger(control, label) {
    const raw = control.value.trim();
    if (!/^-?(0|[1-9]\d*)$/.test(raw)) {
      return invalid(control, `${label} must be an integer.`);
    }
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < -2147483648 || value > 2147483647) {
      return invalid(control, `${label} must be an integer.`);
    }
    return value;
  }

  function readPositiveInteger(control, label) {
    const value = readInteger(control, label);
    if (value == null) return null;
    if (value <= 0) return invalid(control, `${label} must be a positive integer.`);
    return value;
  }

  function readGpa(control) {
    const raw = control.value.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
      return invalid(control, "GPA must be a number from 0.00 to 4.00 with at most two decimal places.");
    }
    const gpa = Number(raw);
    if (gpa < 0 || gpa > 4) {
      return invalid(control, "GPA must be between 0.00 and 4.00.");
    }
    return gpa;
  }

  function readEmail(control) {
    const value = control.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return invalid(control, "Enter an email address such as name@university.edu.");
    }
    return value;
  }

  function readSelect(control, label) {
    const value = control.value.trim();
    if (!value) return invalid(control, `${label} is required.`);
    return value;
  }

  function setSubmitting(form, submitButton, cancelButton, isSubmitting) {
    form.dataset.submitting = isSubmitting ? "true" : "false";
    submitButton.disabled = isSubmitting;
    if (cancelButton) cancelButton.disabled = isSubmitting;
  }

// Students

  function renderStudents(signal) {
    const view = el("section", "view");
    view.id = "students-view";
    const form = createForm();
    form.id = "student-form";
    const inputs = {
      id: textControl("number", { step: "1", inputMode: "numeric" }),
      name: textControl("text", { maxLength: 100 }),
      address: textControl("text", { maxLength: 200 }),
      gpa: textControl("number", { min: 0, max: 4, step: "0.01", inputMode: "decimal", placeholder: "0.00–4.00" }),
    };
    const submitButton = makeButton("Add student", "submit", "btn btn-primary");
    const cancelButton = makeButton("Cancel", "button", "btn");
    cancelButton.hidden = true;
    form.append(
      field("Student ID", inputs.id),
      field("Name", inputs.name),
      field("Address", inputs.address),
      field("GPA", inputs.gpa),
      el("div", "form-actions")
    );
    form.lastChild.append(submitButton, cancelButton);

    const searchInput = textControl("search", { placeholder: "Search by name or student ID" });
    searchInput.id = "student-search";
    searchInput.setAttribute("aria-label", "Search students by name or student ID");
    const count = el("p", "result-count");
    const statusNode = loadingLine();
    const detail = el("div", "detail-panel");
    detail.id = "student-detail";
    const columns = [
      { key: "id", label: "ID" },
      { key: "name", label: "Name" },
      { key: "address", label: "Address" },
      { key: "gpa", label: "GPA", format: formatGpa },
    ];
    const built = buildTable(columns, true, "Students");
    built.table.id = "student-table";

    view.append(
      el("h2", null, "Students"),
      el("p", "hint", "Add, edit, search, and delete student records. GPA must be from 0.00 to 4.00."),
      form,
      el("div", "toolbar"),
      count,
      statusNode,
      built.table,
      detail
    );
    view.querySelector(".toolbar").append(field("Search", searchInput));

    let students = [];
    let editingId = null;
    let openStudentId = null;
    let detailToken = 0;
    let loadFailed = false;
    const loading = createStatus(statusNode, view);
    const beginLoad = createRequestGate();

    function showDetailPlaceholder() {
      clearNode(detail);
      detail.appendChild(el("p", "hint", "Select View on a student to load that student's record."));
    }

    function paintDetail(student) {
      clearNode(detail);
      detail.appendChild(el("h3", null, "Student details"));
      const list = el("dl", "details");
      [
        ["ID", displayValue(student.id)],
        ["Name", displayValue(student.name)],
        ["Address", displayValue(student.address)],
        ["GPA", formatGpa(student.gpa)],
      ].forEach(([label, value]) => {
        list.append(el("dt", null, label), el("dd", null, value));
      });
      const closeButton = makeButton("Close", "button", "btn", () => {
        openStudentId = null;
        detailToken += 1;
        showDetailPlaceholder();
      });
      detail.append(list, closeButton);
    }

    function resetForm() {
      editingId = null;
      form.reset();
      inputs.id.disabled = false;
      submitButton.textContent = "Add student";
      cancelButton.hidden = true;
      clearInvalid(form);
    }

    function startEdit(student) {
      editingId = student.id;
      inputs.id.value = student.id;
      inputs.name.value = student.name ?? "";
      inputs.address.value = student.address ?? "";
      inputs.gpa.value = student.gpa ?? "";
      inputs.id.disabled = true;
      submitButton.textContent = "Save changes";
      cancelButton.hidden = false;
      clearInvalid(form);
      clearMessage();
      inputs.name.focus();
      form.scrollIntoView({ block: "nearest" });
    }

    function readPayload() {
      clearInvalid(form);
      let id = null;
      if (editingId == null) {
        id = readInteger(inputs.id, "Student ID");
        if (id == null) return null;
      }
      const name = readRequiredText(inputs.name, "Name");
      if (name == null) return null;
      const address = readRequiredText(inputs.address, "Address");
      if (address == null) return null;
      const gpa = readGpa(inputs.gpa);
      if (gpa == null) return null;
      if (editingId == null) return { id, name, address, gpa };
      return { name, address, gpa };
    }

    function paint() {
      const query = searchInput.value.trim().toLowerCase();
      const visible = query
        ? students.filter((student) => matchesQuery([student.name, student.id], query))
        : students.slice();
      count.textContent = query
        ? `Showing ${visible.length} of ${students.length}`
        : plural(students.length, "student");
      const emptyMessage = students.length === 0
        ? (loadFailed ? "Students could not be loaded." : "No students found.")
        : "No students match your search.";
      fillTable(built.tbody, columns, visible, emptyMessage, (student) => {
        const label = `${student.name} (ID ${student.id})`;
        return [
          actionButton("View", "btn", `View ${label}`, () => viewStudent(student)),
          actionButton("Edit", "btn", `Edit ${label}`, () => startEdit(student)),
          actionButton("Delete", "btn btn-danger", `Delete ${label}`, () => deleteStudent(student)),
        ];
      });
    }

    async function viewStudent(student) {
      openStudentId = student.id;
      detailToken += 1;
      const token = detailToken;
      clearNode(detail);
      detail.appendChild(el("p", "loading", "Loading student..."));
      try {
        const record = await apiGet(studentUrl(student.id), signal);
        if (signal.aborted || token !== detailToken) return;
        paintDetail(record);
        detail.scrollIntoView({ block: "nearest" });
      } catch (error) {
        if (token !== detailToken) return;
        showDetailPlaceholder();
        handleError(error);
      }
    }

    async function reload() {
      const isCurrent = beginLoad();
      const finish = loading.start();
      try {
        const rows = asList(await apiGet("/api/students", signal));
        if (signal.aborted || !isCurrent()) return;
        students = rows;
        loadFailed = false;
        paint();
        if (openStudentId != null) {
          const openStudent = students.find((student) => student.id === openStudentId);
          if (openStudent) paintDetail(openStudent);
          else {
            openStudentId = null;
            detailToken += 1;
            showDetailPlaceholder();
          }
        }
      } catch (error) {
        if (signal.aborted || !isCurrent()) return;
        loadFailed = true;
        paint();
        throw error;
      } finally {
        finish();
      }
    }

    async function onSubmit() {
      if (form.dataset.submitting === "true") return;
      clearMessage();
      const payload = readPayload();
      if (!payload) return;
      const wasEditing = editingId != null;
      const url = wasEditing ? studentUrl(editingId) : "/api/students";
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        if (wasEditing) await apiPut(url, payload, signal);
        else await apiPost(url, payload, signal);
        resetForm();
        searchInput.value = "";
        await refreshAfterChange(wasEditing ? "Student updated." : "Student added.", reload, signal);
      } catch (error) {
        handleError(error);
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    async function deleteStudent(student) {
      if (form.dataset.submitting === "true") return;
      const label = `${student.name} (ID ${student.id})`;
      if (!window.confirm(`Delete student ${label}? This cannot be undone.`)) return;
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        await apiDelete(studentUrl(student.id), signal);
        if (editingId === student.id) resetForm();
        await refreshAfterChange("Student deleted.", reload, signal);
      } catch (error) {
        handleError(error, { action: "delete", noun: "student" });
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    bindSubmit(form, onSubmit);
    cancelButton.addEventListener("click", () => {
      if (form.dataset.submitting === "true") return;
      resetForm();
      clearMessage();
    });
    searchInput.addEventListener("input", paint);
    showDetailPlaceholder();
    reload().catch((error) => handleError(error));
    return view;
  }

 // Departments

  function renderDepartments(signal) {
    const view = el("section", "view");
    view.id = "departments-view";
    const form = createForm();
    form.id = "department-form";
    const inputs = {
      name: textControl("text", { maxLength: 100 }),
      location: textControl("text", { maxLength: 100 }),
      chair: textControl("text", { maxLength: 100 }),
    };
    const submitButton = makeButton("Add department", "submit", "btn btn-primary");
    const cancelButton = makeButton("Cancel", "button", "btn");
    cancelButton.hidden = true;
    form.append(
      field("Name", inputs.name),
      field("Location", inputs.location),
      field("Chair", inputs.chair)
    );
    const actions = el("div", "form-actions");
    actions.append(submitButton, cancelButton);
    form.appendChild(actions);

    const count = el("p", "result-count");
    const statusNode = loadingLine();
    const columns = [
      { key: "name", label: "Name" },
      { key: "location", label: "Location" },
      { key: "chair", label: "Chair" },
    ];
    const built = buildTable(columns, true, "Departments");
    built.table.id = "department-table";
    view.append(
      el("h2", null, "Departments"),
      el("p", "hint", "Department name is the primary key and cannot be changed after the department is created."),
      form,
      count,
      statusNode,
      built.table
    );

    let departments = [];
    let editingName = null;
    let loadFailed = false;
    const loading = createStatus(statusNode, view);
    const beginLoad = createRequestGate();

    function resetForm() {
      editingName = null;
      form.reset();
      inputs.name.disabled = false;
      submitButton.textContent = "Add department";
      cancelButton.hidden = true;
      clearInvalid(form);
    }

    function startEdit(department) {
      editingName = department.name;
      inputs.name.value = department.name ?? "";
      inputs.location.value = department.location ?? "";
      inputs.chair.value = department.chair ?? "";
      inputs.name.disabled = true;
      submitButton.textContent = "Save changes";
      cancelButton.hidden = false;
      clearInvalid(form);
      clearMessage();
      inputs.location.focus();
      form.scrollIntoView({ block: "nearest" });
    }

    function readPayload() {
      clearInvalid(form);
      let name = null;
      if (editingName == null) {
        name = readRequiredText(inputs.name, "Name");
        if (name == null) return null;
      }
      const location = readRequiredText(inputs.location, "Location");
      if (location == null) return null;
      const chair = readRequiredText(inputs.chair, "Chair");
      if (chair == null) return null;
      if (editingName == null) return { name, location, chair };
      return { location, chair };
    }

    function paint() {
      count.textContent = plural(departments.length, "department");
      fillTable(
        built.tbody,
        columns,
        departments,
        loadFailed ? "Departments could not be loaded." : "No departments found.",
        (department) => {
          const label = `department ${department.name}`;
          return [
            actionButton("Edit", "btn", `Edit ${label}`, () => startEdit(department)),
            actionButton("Delete", "btn btn-danger", `Delete ${label}`, () => deleteDepartment(department)),
          ];
        }
      );
    }

    async function reload() {
      const isCurrent = beginLoad();
      const finish = loading.start();
      try {
        const rows = asList(await apiGet("/api/departments", signal));
        if (signal.aborted || !isCurrent()) return;
        departments = rows;
        loadFailed = false;
        paint();
      } catch (error) {
        if (signal.aborted || !isCurrent()) return;
        loadFailed = true;
        paint();
        throw error;
      } finally {
        finish();
      }
    }

    async function onSubmit() {
      if (form.dataset.submitting === "true") return;
      clearMessage();
      const payload = readPayload();
      if (!payload) return;
      const wasEditing = editingName != null;
      const url = wasEditing ? departmentUrl(editingName) : "/api/departments";
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        if (wasEditing) await apiPut(url, payload, signal);
        else await apiPost(url, payload, signal);
        resetForm();
        await refreshAfterChange(wasEditing ? "Department updated." : "Department added.", reload, signal);
      } catch (error) {
        handleError(error);
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    async function deleteDepartment(department) {
      if (form.dataset.submitting === "true") return;
      if (!window.confirm(`Delete department ${department.name}? This cannot be undone.`)) return;
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        await apiDelete(departmentUrl(department.name), signal);
        if (editingName === department.name) resetForm();
        await refreshAfterChange("Department deleted.", reload, signal);
      } catch (error) {
        handleError(error, { action: "delete", noun: "department" });
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    bindSubmit(form, onSubmit);
    cancelButton.addEventListener("click", () => {
      if (form.dataset.submitting === "true") return;
      resetForm();
      clearMessage();
    });
    reload().catch((error) => handleError(error));
    return view;
  }

// Courses

  function renderCourses(signal) {
    const view = el("section", "view");
    view.id = "courses-view";
    const form = createForm();
    form.id = "course-form";
    const inputs = {
      departmentName: textControl("text", { kind: "select" }),
      number: textControl("number", { step: "1", inputMode: "numeric" }),
      title: textControl("text", { maxLength: 100 }),
      credits: textControl("number", { min: 1, step: "1", inputMode: "numeric" }),
      description: textControl("text", { kind: "textarea", maxLength: 255, rows: 3 }),
    };
    inputs.departmentName.id = "course-department";
    const submitButton = makeButton("Add course", "submit", "btn btn-primary");
    const cancelButton = makeButton("Cancel", "button", "btn");
    cancelButton.hidden = true;
    form.append(
      field("Department", inputs.departmentName),
      field("Number", inputs.number),
      field("Title", inputs.title),
      field("Credits", inputs.credits),
      field("Description", inputs.description, true)
    );
    const actions = el("div", "form-actions");
    actions.append(submitButton, cancelButton);
    form.appendChild(actions);

    const departmentHint = el("p", "hint", "Add a department before creating a course.");
    const departmentFilter = textControl("text", { kind: "select" });
    departmentFilter.id = "course-department-filter";
    departmentFilter.setAttribute("aria-label", "Filter courses by department");
    const count = el("p", "result-count");
    const statusNode = loadingLine();
    const columns = [
      { key: "departmentName", label: "Department" },
      { key: "number", label: "Number" },
      { key: "title", label: "Title" },
      { key: "credits", label: "Credits" },
      { key: "description", label: "Description" },
    ];
    const built = buildTable(columns, true, "Courses");
    built.table.id = "course-table";

    view.append(
      el("h2", null, "Courses"),
      el("p", "hint", "A course is identified by its department and course number together."),
      form,
      departmentHint,
      el("div", "toolbar"),
      count,
      statusNode,
      built.table
    );
    view.querySelector(".toolbar").append(field("Department", departmentFilter));

    let courses = [];
    let departments = [];
    let editingKey = null;
    let loadFailed = false;
    const loading = createStatus(statusNode, view);
    const beginLoad = createRequestGate();

    function courseListUrl() {
      if (!departmentFilter.value) return "/api/courses";
      return `/api/courses?department=${pathSegment(departmentFilter.value)}`;
    }

    function fillDepartmentControls() {
      const items = departments.map((department) => ({
        value: department.name,
        label: department.name,
      }));
      fillSelect(departmentFilter, items, "All departments");
      fillSelect(inputs.departmentName, items, "Select a department");
      departmentHint.hidden = editingKey != null || departments.length > 0;
    }

    function resetForm() {
      editingKey = null;
      form.reset();
      inputs.departmentName.disabled = false;
      inputs.number.disabled = false;
      submitButton.textContent = "Add course";
      cancelButton.hidden = true;
      clearInvalid(form);
      departmentHint.hidden = departments.length > 0;
    }

    function startEdit(course) {
      editingKey = {
        departmentName: course.departmentName,
        number: course.number,
      };
      ensureOption(inputs.departmentName, course.departmentName, course.departmentName);
      inputs.number.value = course.number;
      inputs.title.value = course.title ?? "";
      inputs.credits.value = course.credits ?? "";
      inputs.description.value = course.description ?? "";
      inputs.departmentName.disabled = true;
      inputs.number.disabled = true;
      submitButton.textContent = "Save changes";
      cancelButton.hidden = false;
      departmentHint.hidden = true;
      clearInvalid(form);
      clearMessage();
      inputs.title.focus();
      form.scrollIntoView({ block: "nearest" });
    }

    function readPayload() {
      clearInvalid(form);
      let departmentName = null;
      let number = null;
      if (editingKey == null) {
        departmentName = readSelect(inputs.departmentName, "Department");
        if (departmentName == null) return null;
        number = readInteger(inputs.number, "Course number");
        if (number == null) return null;
      }
      const title = readRequiredText(inputs.title, "Title");
      if (title == null) return null;
      const credits = readPositiveInteger(inputs.credits, "Credits");
      if (credits == null) return null;
      const description = readRequiredText(inputs.description, "Description");
      if (description == null) return null;
      if (editingKey == null) return { departmentName, number, title, credits, description };
      return { title, credits, description };
    }

    function paint() {
      count.textContent = departmentFilter.value
        ? `${plural(courses.length, "course")} in ${departmentFilter.value}`
        : plural(courses.length, "course");
      fillTable(
        built.tbody,
        columns,
        courses,
        loadFailed ? "Courses could not be loaded." : "No courses found.",
        (course) => {
          const label = `${course.departmentName} ${course.number}`;
          return [
            actionButton("Edit", "btn", `Edit ${label}`, () => startEdit(course)),
            actionButton("Delete", "btn btn-danger", `Delete ${label}`, () => deleteCourse(course)),
          ];
        }
      );
    }

    async function reload() {
      const isCurrent = beginLoad();
      const finish = loading.start();
      try {
        const rows = asList(await apiGet(courseListUrl(), signal));
        if (signal.aborted || !isCurrent()) return;
        courses = rows;
        loadFailed = false;
        paint();
      } catch (error) {
        if (signal.aborted || !isCurrent()) return;
        loadFailed = true;
        paint();
        throw error;
      } finally {
        finish();
      }
    }

    async function loadDepartments() {
      try {
        const rows = asList(await apiGet("/api/departments", signal));
        if (signal.aborted) return;
        departments = rows;
        fillDepartmentControls();
      } catch (error) {
        handleError(error);
      }
    }

    async function onSubmit() {
      if (form.dataset.submitting === "true") return;
      clearMessage();
      const payload = readPayload();
      if (!payload) return;
      const wasEditing = editingKey != null;
      const key = editingKey;
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        if (wasEditing) {
          await apiPut(courseUrl(key.departmentName, key.number), payload, signal);
        } else {
          await apiPost("/api/courses", payload, signal);
          if (departmentFilter.value && departmentFilter.value !== payload.departmentName) {
            departmentFilter.value = payload.departmentName;
          }
        }
        resetForm();
        await refreshAfterChange(wasEditing ? "Course updated." : "Course added.", reload, signal);
      } catch (error) {
        handleError(error);
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    async function deleteCourse(course) {
      if (form.dataset.submitting === "true") return;
      const label = `${course.departmentName} ${course.number} (${course.title})`;
      if (!window.confirm(`Delete course ${label}? This cannot be undone.`)) return;
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        await apiDelete(courseUrl(course.departmentName, course.number), signal);
        if (
          editingKey
          && editingKey.departmentName === course.departmentName
          && Number(editingKey.number) === Number(course.number)
        ) {
          resetForm();
        }
        await refreshAfterChange("Course deleted.", reload, signal);
      } catch (error) {
        handleError(error, { action: "delete", noun: "course" });
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    bindSubmit(form, onSubmit);
    cancelButton.addEventListener("click", () => {
      if (form.dataset.submitting === "true") return;
      resetForm();
      clearMessage();
    });
    departmentFilter.addEventListener("change", () => {
      reload().catch((error) => handleError(error));
    });
    fillDepartmentControls();
    loadDepartments();
    reload().catch((error) => handleError(error));
    return view;
  }

// Instructors

  function renderInstructors(signal) {
    const view = el("section", "view");
    view.id = "instructors-view";
    const form = createForm();
    form.id = "instructor-form";
    const inputs = {
      id: textControl("number", { step: "1", inputMode: "numeric" }),
      name: textControl("text", { maxLength: 100 }),
      address: textControl("text", { maxLength: 200 }),
      email: textControl("email", { maxLength: 100 }),
    };
    const submitButton = makeButton("Add instructor", "submit", "btn btn-primary");
    const cancelButton = makeButton("Cancel", "button", "btn");
    cancelButton.hidden = true;
    form.append(
      field("Instructor ID", inputs.id),
      field("Name", inputs.name),
      field("Address", inputs.address),
      field("Email", inputs.email)
    );
    const actions = el("div", "form-actions");
    actions.append(submitButton, cancelButton);
    form.appendChild(actions);

    const searchInput = textControl("search", { placeholder: "Search by name" });
    searchInput.id = "instructor-search";
    searchInput.setAttribute("aria-label", "Search instructors by name");
    const count = el("p", "result-count");
    const statusNode = loadingLine();
    const columns = [
      { key: "id", label: "ID" },
      { key: "name", label: "Name" },
      { key: "address", label: "Address" },
      { key: "email", label: "Email" },
    ];
    const built = buildTable(columns, true, "Instructors");
    built.table.id = "instructor-table";
    view.append(
      el("h2", null, "Instructors"),
      el("p", "hint", "Add, edit, search, and delete instructor records."),
      form,
      el("div", "toolbar"),
      count,
      statusNode,
      built.table
    );
    view.querySelector(".toolbar").append(field("Search", searchInput));

    let instructors = [];
    let editingId = null;
    let loadFailed = false;
    const loading = createStatus(statusNode, view);
    const beginLoad = createRequestGate();

    function resetForm() {
      editingId = null;
      form.reset();
      inputs.id.disabled = false;
      submitButton.textContent = "Add instructor";
      cancelButton.hidden = true;
      clearInvalid(form);
    }

    function startEdit(instructor) {
      editingId = instructor.id;
      inputs.id.value = instructor.id;
      inputs.name.value = instructor.name ?? "";
      inputs.address.value = instructor.address ?? "";
      inputs.email.value = instructor.email ?? "";
      inputs.id.disabled = true;
      submitButton.textContent = "Save changes";
      cancelButton.hidden = false;
      clearInvalid(form);
      clearMessage();
      inputs.name.focus();
      form.scrollIntoView({ block: "nearest" });
    }

    function readPayload() {
      clearInvalid(form);
      let id = null;
      if (editingId == null) {
        id = readInteger(inputs.id, "Instructor ID");
        if (id == null) return null;
      }
      const name = readRequiredText(inputs.name, "Name");
      if (name == null) return null;
      const address = readRequiredText(inputs.address, "Address");
      if (address == null) return null;
      const email = readEmail(inputs.email);
      if (email == null) return null;
      if (editingId == null) return { id, name, address, email };
      return { name, address, email };
    }

    function paint() {
      const query = searchInput.value.trim().toLowerCase();
      const visible = query
        ? instructors.filter((instructor) => matchesQuery([instructor.name], query))
        : instructors.slice();
      count.textContent = query
        ? `Showing ${visible.length} of ${instructors.length}`
        : plural(instructors.length, "instructor");
      const emptyMessage = instructors.length === 0
        ? (loadFailed ? "Instructors could not be loaded." : "No instructors found.")
        : "No instructors match your search.";
      fillTable(built.tbody, columns, visible, emptyMessage, (instructor) => {
        const label = `${instructor.name} (ID ${instructor.id})`;
        return [
          actionButton("Edit", "btn", `Edit ${label}`, () => startEdit(instructor)),
          actionButton("Delete", "btn btn-danger", `Delete ${label}`, () => deleteInstructor(instructor)),
        ];
      });
    }

    async function reload() {
      const isCurrent = beginLoad();
      const finish = loading.start();
      try {
        const rows = asList(await apiGet("/api/instructors", signal));
        if (signal.aborted || !isCurrent()) return;
        instructors = rows;
        loadFailed = false;
        paint();
      } catch (error) {
        if (signal.aborted || !isCurrent()) return;
        loadFailed = true;
        paint();
        throw error;
      } finally {
        finish();
      }
    }

    async function onSubmit() {
      if (form.dataset.submitting === "true") return;
      clearMessage();
      const payload = readPayload();
      if (!payload) return;
      const wasEditing = editingId != null;
      const url = wasEditing ? `/api/instructors/${editingId}` : "/api/instructors";
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        if (wasEditing) await apiPut(url, payload, signal);
        else await apiPost(url, payload, signal);
        resetForm();
        searchInput.value = "";
        await refreshAfterChange(wasEditing ? "Instructor updated." : "Instructor added.", reload, signal);
      } catch (error) {
        handleError(error);
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    async function deleteInstructor(instructor) {
      if (form.dataset.submitting === "true") return;
      const label = `${instructor.name} (ID ${instructor.id})`;
      if (!window.confirm(`Delete instructor ${label}? This cannot be undone.`)) return;
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        await apiDelete(`/api/instructors/${instructor.id}`, signal);
        if (editingId === instructor.id) resetForm();
        await refreshAfterChange("Instructor deleted.", reload, signal);
      } catch (error) {
        handleError(error, { action: "delete", noun: "instructor" });
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    bindSubmit(form, onSubmit);
    cancelButton.addEventListener("click", () => {
      if (form.dataset.submitting === "true") return;
      resetForm();
      clearMessage();
    });
    searchInput.addEventListener("input", paint);
    reload().catch((error) => handleError(error));
    return view;
  }

// Sections

  function renderSections(signal) {
    const view = el("section", "view");
    view.id = "sections-view";
    const departmentFilter = textControl("text", { kind: "select" });
    departmentFilter.id = "section-department-filter";
    departmentFilter.setAttribute("aria-label", "Filter sections by department");
    const count = el("p", "result-count");
    const statusNode = loadingLine();
    const columns = [
      { key: "departmentName", label: "Department" },
      { key: "courseNumber", label: "Course number" },
      { key: "id", label: "Section ID" },
      { key: "semester", label: "Semester" },
      { key: "year", label: "Year" },
    ];
    const built = buildTable(columns, true, "Sections");
    built.table.id = "section-table";
    const rosterHeading = el("h3", null, "Enrolled students");
    const roster = el("div");
    roster.id = "section-roster";

    view.append(
      el("h2", null, "Sections"),
      el("p", "hint", "A section is identified by department, course number, and section id together. Section ids are not unique across courses."),
      el("div", "toolbar"),
      count,
      statusNode,
      built.table,
      rosterHeading,
      roster
    );
    view.querySelector(".toolbar").append(field("Department", departmentFilter));

    let sections = [];
    let selected = null;
    let loadFailed = false;
    const loading = createStatus(statusNode, view);
    const beginLoad = createRequestGate();

    function visibleSections() {
      if (!departmentFilter.value) return sections;
      return sections.filter((section) => section.departmentName === departmentFilter.value);
    }

    function showRosterMessage(message) {
      clearNode(roster);
      roster.appendChild(el("p", "empty-message", message));
    }

    function paint() {
      const visible = visibleSections();
      count.textContent = departmentFilter.value
        ? `${plural(visible.length, "section")} in ${departmentFilter.value}`
        : plural(sections.length, "section");
      fillTable(
        built.tbody,
        columns,
        visible,
        loadFailed ? "Sections could not be loaded." : "No sections found.",
        (section) => [
          actionButton("View students", "btn", `View students in ${sectionLabel(section)}`, () => showRoster(section)),
        ],
        (section) => (sameSection(section, selected) ? "selected" : "")
      );
    }

    async function showRoster(section) {
      selected = section;
      paint();
      rosterHeading.textContent = `Students in ${sectionLabel(section)}`;
      clearNode(roster);
      roster.appendChild(el("p", "loading", "Loading students..."));
      try {
        const students = asList(await apiGet(sectionStudentsUrl(section), signal));
        if (signal.aborted || !sameSection(selected, section)) return;
        clearNode(roster);
        roster.appendChild(renderRecordsTable(
          [
            { key: "id", label: "Student ID" },
            { key: "name", label: "Name" },
            { key: "address", label: "Address" },
            { key: "gpa", label: "GPA", format: formatGpa },
          ],
          students,
          "No students are enrolled in this section.",
          `Students in ${sectionLabel(section)}`
        ));
      } catch (error) {
        if (isAbort(error) || !sameSection(selected, section)) return;
        showRosterMessage("Enrolled students could not be loaded.");
        handleError(error);
      }
    }

    async function reload() {
      const isCurrent = beginLoad();
      const finish = loading.start();
      try {
        const sectionRows = await apiGet("/api/sections", signal);
        if (signal.aborted || !isCurrent()) return;
        sections = asList(sectionRows);
        try {
          const departmentRows = asList(await apiGet("/api/departments", signal));
          if (!signal.aborted && isCurrent()) {
            fillSelect(
              departmentFilter,
              departmentRows.map((department) => ({
                value: department.name,
                label: department.name,
              })),
              "All departments"
            );
          }
        } catch (error) {
          if (!isAbort(error)) handleError(error);
          if (!departmentFilter.options.length) {
            fillSelect(departmentFilter, [], "All departments");
          }
        }
        if (signal.aborted || !isCurrent()) return;
        loadFailed = false;
        paint();
        const current = sections.find((section) => sameSection(section, selected));
        if (current) {
          await showRoster(current);
        } else if (sections.length > 0) {
          await showRoster(sections[0]);
        } else {
          selected = null;
          rosterHeading.textContent = "Enrolled students";
          showRosterMessage("No sections found.");
        }
      } catch (error) {
        if (signal.aborted || !isCurrent()) return;
        loadFailed = true;
        paint();
        throw error;
      } finally {
        finish();
      }
    }

    departmentFilter.addEventListener("change", paint);
    rosterHeading.textContent = "Enrolled students";
    showRosterMessage("Select View students on a section to see its roster.");
    reload().catch((error) => handleError(error));
    return view;
  }

// Enrollments

  function renderEnrollments(signal) {
    const view = el("section", "view");
    view.id = "enrollments-view";
    const form = createForm();
    form.id = "enrollment-form";
    const sectionSelect = textControl("text", { kind: "select" });
    sectionSelect.id = "enrollment-section";
    const studentSelect = textControl("text", { kind: "select" });
    studentSelect.id = "enrollment-student";
    const submitButton = makeButton("Enroll student", "submit", "btn btn-primary");
    form.append(
      field("Section", sectionSelect),
      field("Student", studentSelect)
    );
    const actions = el("div", "form-actions");
    actions.appendChild(submitButton);
    form.appendChild(actions);

    const statusNode = loadingLine();
    const rosterHeading = el("h3", null, "Enrolled students");
    const roster = el("div");
    roster.id = "enrollment-roster";

    view.append(
      el("h2", null, "Enrollments"),
      el("p", "hint", "An enrollment is identified by department, course number, section id, and student id. Choose a real section and student from the lists below."),
      form,
      statusNode,
      rosterHeading,
      roster
    );

    let sections = [];
    let students = [];
    const loading = createStatus(statusNode, view);
    let rosterToken = 0;

    function fillChoices() {
      fillSelect(
        sectionSelect,
        sections.map((section, index) => ({ value: String(index), label: sectionLabel(section) })),
        "Select a section"
      );
      const studentItems = students
        .slice()
        .sort((left, right) => String(left.name).localeCompare(String(right.name)))
        .map((student) => ({
          value: String(student.id),
          label: `${student.id} — ${student.name}`,
        }));
      fillSelect(studentSelect, studentItems, "Select a student");
    }

    function showRosterMessage(message) {
      clearNode(roster);
      roster.appendChild(el("p", "empty-message", message));
    }

    async function loadRoster() {
      const section = selectedByIndex(sectionSelect, sections);
      rosterToken += 1;
      const token = rosterToken;
      if (!section) {
        rosterHeading.textContent = "Enrolled students";
        showRosterMessage("Choose a section to see who is enrolled.");
        return;
      }
      rosterHeading.textContent = `Students in ${sectionLabel(section)}`;
      clearNode(roster);
      roster.appendChild(el("p", "loading", "Loading students..."));
      try {
        const enrolled = asList(await apiGet(sectionStudentsUrl(section), signal));
        if (signal.aborted || token !== rosterToken) return;
        clearNode(roster);
        const columns = [
          { key: "id", label: "Student ID" },
          { key: "name", label: "Name" },
          { key: "gpa", label: "GPA", format: formatGpa },
        ];
        const built = buildTable(columns, true, `Students in ${sectionLabel(section)}`);
        fillTable(built.tbody, columns, enrolled, "No students are enrolled in this section.", (student) => [
          actionButton(
            "Remove",
            "btn btn-danger",
            `Remove ${student.name} from ${sectionLabel(section)}`,
            () => removeEnrollment(section, student)
          ),
        ]);
        roster.appendChild(built.table);
      } catch (error) {
        if (signal.aborted || token !== rosterToken) return;
        showRosterMessage("Enrolled students could not be loaded.");
        throw error;
      }
    }

    async function loadChoices() {
      const finish = loading.start();
      try {
        const [sectionRows, studentRows] = await Promise.all([
          apiGet("/api/sections", signal),
          apiGet("/api/students", signal),
        ]);
        if (signal.aborted) return;
        sections = asList(sectionRows);
        students = asList(studentRows);
        fillChoices();
        if (sections.length === 0) {
          showRosterMessage("No sections found.");
          return;
        }
        sectionSelect.value = "0";
        try {
          await loadRoster();
        } catch (error) {
          if (!isAbort(error)) handleError(error);
        }
      } catch (error) {
        handleError(error);
        showRosterMessage("Sections and students could not be loaded.");
      } finally {
        finish();
      }
    }

    async function onSubmit() {
      if (form.dataset.submitting === "true") return;
      clearMessage();
      clearInvalid(form);
      const section = selectedByIndex(sectionSelect, sections);
      if (!section) {
        invalid(sectionSelect, "Section is required.");
        return;
      }
      if (studentSelect.value.trim() === "") {
        invalid(studentSelect, "Student is required.");
        return;
      }
      const studentId = readInteger(studentSelect, "Student");
      if (studentId == null) return;
      setSubmitting(form, submitButton, null, true);
      let enrolled = false;
      try {
        await apiPost("/api/enrollments", {
          departmentName: section.departmentName,
          courseNumber: Number(section.courseNumber),
          sectionId: Number(section.id),
          studentId,
        }, signal);
        enrolled = true;
        studentSelect.value = "";
        await loadRoster();
        if (!signal.aborted) showMessage("Student enrolled.", "success");
      } catch (error) {
        if (enrolled && !isAbort(error)) {
          showMessage(`Student enrolled, but the roster could not be refreshed. ${error.message}`, "error");
        } else {
          handleError(error);
        }
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, null, false);
      }
    }

    async function removeEnrollment(section, student) {
      if (form.dataset.submitting === "true") return;
      const label = `${student.name} (ID ${student.id})`;
      if (!window.confirm(`Remove ${label} from ${sectionLabel(section)}?`)) return;
      setSubmitting(form, submitButton, null, true);
      let removed = false;
      try {
        await apiDelete(enrollmentUrl(section, student.id), signal);
        removed = true;
        if (sameSection(selectedByIndex(sectionSelect, sections), section)) {
          await loadRoster();
        }
        if (!signal.aborted) showMessage("Enrollment removed.", "success");
      } catch (error) {
        if (removed && !isAbort(error)) {
          showMessage(`Enrollment removed, but the roster could not be refreshed. ${error.message}`, "error");
        } else {
          handleError(error, { action: "delete", noun: "enrollment" });
        }
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, null, false);
      }
    }

    bindSubmit(form, onSubmit);
    sectionSelect.addEventListener("change", () => {
      loadRoster().catch((error) => handleError(error));
    });
    showRosterMessage("Choose a section to see who is enrolled.");
    loadChoices();
    return view;
  }

// Reports

  function renderReports(signal) {
    const view = el("section", "view");
    view.id = "reports-view";
    const reports = [
      {
        id: "gpa-above",
        label: "Students with GPA above a value",
        hint: "Lists students whose GPA is strictly greater than the value you enter.",
        input: "gpa",
        columns: [
          { key: "id", label: "Student ID" },
          { key: "name", label: "Name" },
          { key: "gpa", label: "GPA", format: formatGpa },
        ],
      },
      {
        id: "majors",
        label: "Students and their majors",
        hint: "Each student who has declared a major.",
        url: "/api/reports/students/majors",
        columns: [
          { key: "name", label: "Student" },
          { key: "departmentName", label: "Major" },
        ],
      },
      {
        id: "minors",
        label: "Students and their minors",
        hint: "Each student who has declared a minor.",
        url: "/api/reports/students/minors",
        columns: [
          { key: "name", label: "Student" },
          { key: "departmentName", label: "Minor" },
        ],
      },
      {
        id: "course-instructors",
        label: "Courses taught by each instructor",
        hint: "Course titles and the instructors who teach them.",
        url: "/api/reports/courses/instructors",
        columns: [
          { key: "title", label: "Course" },
          { key: "instructor", label: "Instructor" },
        ],
      },
      {
        id: "course-students",
        label: "Students enrolled in a selected course",
        hint: "Distinct students enrolled in the selected course title.",
        input: "course",
        columns: [
          { key: "id", label: "Student ID" },
          { key: "name", label: "Name" },
        ],
      },
      {
        id: "major-counts",
        label: "Number of students in each major",
        hint: "How many students have declared each major.",
        url: "/api/reports/majors/counts",
        columns: [
          { key: "departmentName", label: "Major" },
          { key: "totalStudents", label: "Students" },
        ],
      },
      {
        id: "average-gpa",
        label: "Average student GPA",
        hint: "The average GPA across all students.",
        url: "/api/reports/gpa/average",
        single: true,
        columns: [
          { key: "averageGPA", label: "Average GPA", format: formatAverageGpa },
        ],
      },
      {
        id: "average-gpa-major",
        label: "Average GPA by major",
        hint: "The average GPA of students in each major.",
        url: "/api/reports/majors/average-gpa",
        columns: [
          { key: "departmentName", label: "Major" },
          { key: "averageGPA", label: "Average GPA", format: formatGpa },
        ],
      },
      {
        id: "enrollment-counts",
        label: "Enrollment count per section",
        hint: "How many students are enrolled in each section. Sections with nobody enrolled are omitted.",
        url: "/api/reports/sections/enrollment-counts",
        columns: [
          { key: "departmentName", label: "Department" },
          { key: "courseNumber", label: "Course number" },
          { key: "sectionId", label: "Section ID" },
          { key: "enrolledStudents", label: "Enrolled students" },
        ],
      },
      {
        id: "advisors",
        label: "Students and their academic advisors",
        hint: "Each student who has an academic advisor.",
        url: "/api/reports/students/advisors",
        columns: [
          { key: "student", label: "Student" },
          { key: "advisor", label: "Advisor" },
        ],
      },
    ];

    const picker = textControl("text", { kind: "select" });
    picker.id = "report-picker";
    reports.forEach((report) => {
      const option = document.createElement("option");
      option.value = report.id;
      option.textContent = report.label;
      picker.appendChild(option);
    });

    const gpaInput = textControl("number", {
      min: 0,
      max: 4,
      step: "0.01",
      inputMode: "decimal",
      placeholder: "3.50",
    });
    gpaInput.id = "report-min-gpa";
    gpaInput.value = "3.5";
    const gpaField = field("Minimum GPA", gpaInput);

    const courseSelect = textControl("text", { kind: "select" });
    courseSelect.id = "report-course";
    const courseField = field("Course", courseSelect);
    courseField.hidden = true;

    const runButton = makeButton("Run report", "button", "btn btn-primary");
    const hint = el("p", "hint");
    const statusNode = loadingLine();
    const results = el("div");
    results.id = "report-results";

    view.append(
      el("h2", null, "Reports"),
      el("p", "hint", "Each report calls an existing Flask endpoint. The browser does not write its own SQL."),
      el("div", "toolbar"),
      hint,
      statusNode,
      results
    );
    const toolbar = view.querySelector(".toolbar");
    toolbar.append(field("Report", picker), gpaField, courseField, runButton);

    const loading = createStatus(statusNode, view);

    function currentReport() {
      return reports.find((report) => report.id === picker.value) || reports[0];
    }

    function syncControls() {
      const report = currentReport();
      gpaField.hidden = report.input !== "gpa";
      courseField.hidden = report.input !== "course";
      hint.textContent = report.hint;
    }

    function showResultsMessage(message) {
      clearNode(results);
      results.appendChild(el("p", "empty-message", message));
    }

    async function loadCourseTitles() {
      try {
        const courses = asList(await apiGet("/api/courses", signal));
        if (signal.aborted) return;
        const titles = Array.from(new Set(
          courses
            .map((course) => String(course.title ?? "").trim())
            .filter((title) => title !== "")
        )).sort((left, right) => left.localeCompare(right));
        fillSelect(
          courseSelect,
          titles.map((title) => ({ value: title, label: title })),
          "Select a course"
        );
      } catch (error) {
        handleError(error);
      }
    }

    async function runReport() {
      if (runButton.disabled) return;
      const report = currentReport();
      clearMessage();
      let url = report.url;
      if (report.input === "gpa") {
        clearInvalid(view);
        const minGpa = readGpa(gpaInput);
        if (minGpa == null) return;
        url = `/api/reports/students/gpa-above?min=${encodeURIComponent(minGpa)}`;
      } else if (report.input === "course") {
        clearInvalid(view);
        const title = readSelect(courseSelect, "Course");
        if (title == null) return;
        url = `/api/reports/courses/${pathSegment(title)}/students`;
      }

      runButton.disabled = true;
      const finish = loading.start();
      showResultsMessage("Loading report...");
      try {
        const data = await apiGet(url, signal);
        if (signal.aborted) return;
        const rows = report.single ? (data ? [data] : []) : asList(data);
        clearNode(results);
        results.appendChild(renderRecordsTable(report.columns, rows, "No records found.", report.label));
      } catch (error) {
        if (isAbort(error)) return;
        showResultsMessage("The report could not be loaded.");
        handleError(error);
      } finally {
        finish();
        if (!signal.aborted) runButton.disabled = false;
      }
    }

    picker.addEventListener("change", () => {
      syncControls();
      clearMessage();
      showResultsMessage("Click Run report to load results.");
    });
    runButton.addEventListener("click", () => {
      runReport();
    });
    syncControls();
    showResultsMessage("Click Run report to load results.");
    loadCourseTitles();
    return view;
  }

  function formatAverageGpa(value) {
    if (value === null || value === undefined || value === "") return "No students";
    return formatGpa(value);
  }

// Template pages 

  function initTemplatePage(page) {
    notification = document.getElementById("notification");
    const controller = new AbortController();
    window.addEventListener("pagehide", () => controller.abort());
    const starters = {
      dashboard: initDashboardPage,
      students: initStudentsPage,
      departments: initDepartmentsPage,
      courses: initCoursesPage,
      instructors: initInstructorsPage,
    };
    const start = starters[page];
    if (start) start(controller.signal);
  }

  function showFormError(node, message) {
    if (!node) return;
    if (!message) {
      node.hidden = true;
      node.textContent = "";
      return;
    }
    node.hidden = false;
    node.textContent = message;
  }

  function takeValue(value, formError) {
    if (value != null) return value;
    const message = notification && notification.textContent
      ? notification.textContent
      : "Check the highlighted field.";
    showFormError(formError, message);
    return null;
  }

  function setListMode(parts, mode, message) {
    if (parts.loading) parts.loading.hidden = mode !== "loading";
    if (parts.empty) {
      parts.empty.hidden = mode !== "empty";
      if (mode === "empty" && message) parts.empty.textContent = message;
    }
    if (parts.error) {
      parts.error.hidden = mode !== "error";
      if (mode === "error" && message) parts.error.textContent = message;
    }
    if (parts.table) {
      parts.table.hidden = mode !== "ready";
      parts.table.setAttribute("aria-busy", mode === "loading" ? "true" : "false");
    }
  }

  function bindDialog(dialog, form, formError, cancelButton) {
    if (cancelButton) {
      cancelButton.addEventListener("click", () => {
        if (form.dataset.submitting === "true") return;
        clearMessage();
        dialog.close();
      });
    }
    dialog.addEventListener("cancel", (event) => {
      if (form.dataset.submitting === "true") event.preventDefault();
      else clearMessage();
    });
    dialog.addEventListener("close", () => {
      showFormError(formError, "");
      clearInvalid(form);
    });
  }

  function bindLiveSearch(form, controls, onChange) {
    if (form) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        onChange();
      });
    }
    controls.forEach((control) => {
      if (control) control.addEventListener("input", onChange);
    });
  }

  function openDialog(dialog, focusTarget) {
    if (!dialog.open) dialog.showModal();
    if (focusTarget && !focusTarget.disabled) focusTarget.focus();
  }

  function initDashboardPage(signal) {
    const loading = document.getElementById("dashboard-loading");
    const errorNode = document.getElementById("dashboard-error");
    const departmentBody = document.getElementById("department-table-body");
    const majorBody = document.getElementById("major-table-body");
    const departmentTable = document.getElementById("department-table");
    const majorTable = document.getElementById("major-table");

    async function load() {
      if (loading) loading.hidden = false;
      if (errorNode) errorNode.hidden = true;
      const results = await Promise.allSettled([
        apiGet("/api/departments", signal),
        apiGet("/api/reports/majors/counts", signal),
      ]);
      if (signal.aborted) return;

      const [departments, majors] = results;
      const failures = [];

      if (departments.status === "fulfilled" && departmentBody) {
        if (departmentTable) departmentTable.hidden = false;
        fillTable(
          departmentBody,
          [
            { key: "name", label: "Name" },
            { key: "location", label: "Location" },
            { key: "chair", label: "Chair" },
          ],
          asList(departments.value),
          "No departments were found."
        );
      } else if (departments.status !== "fulfilled") {
        failures.push(departments.reason);
      }

      if (majors.status === "fulfilled" && majorBody) {
        if (majorTable) majorTable.hidden = false;
        fillTable(
          majorBody,
          [
            { key: "departmentName", label: "Department" },
            { key: "totalStudents", label: "Students" },
          ],
          asList(majors.value),
          "No declared majors were found."
        );
      } else if (majors.status !== "fulfilled") {
        failures.push(majors.reason);
      }

      if (loading) loading.hidden = true;
      if (errorNode) {
        if (failures.length === 0) {
          errorNode.hidden = true;
          errorNode.textContent = "";
        } else {
          const first = failures[0];
          errorNode.hidden = false;
          errorNode.textContent = first && first.message
            ? first.message
            : "Some university records could not be loaded.";
        }
      }
    }

    load().catch((error) => {
      if (!isAbort(error)) handleError(error);
    });
  }

  function initStudentsPage(signal) {
    const form = document.getElementById("student-form");
    const dialog = document.getElementById("student-dialog");
    const tbody = document.getElementById("student-table-body");
    if (!form || !dialog || !tbody) return;

    const parts = {
      table: document.getElementById("student-table"),
      loading: document.getElementById("student-loading"),
      empty: document.getElementById("student-empty"),
      error: document.getElementById("student-error"),
    };
    const count = document.getElementById("student-count");
    const formError = document.getElementById("student-form-error");
    const nameSearch = document.getElementById("student-search");
    const idSearch = document.getElementById("student-search-id");
    const submitButton = document.getElementById("student-submit");
    const cancelButton = document.getElementById("student-cancel");
    const dialogTitle = document.getElementById("student-dialog-title");
    const idInput = document.getElementById("student-id");
    const nameInput = document.getElementById("student-name");
    const addressInput = document.getElementById("student-address");
    const gpaInput = document.getElementById("student-gpa");
    const majorOptions = document.getElementById("student-major-options");
    const minorOptions = document.getElementById("student-minor-options");
    const advisorSelect = document.getElementById("student-advisor");
    const detail = document.getElementById("student-detail");
    const detailTitle = document.getElementById("student-detail-title");
    const detailSummary = document.getElementById("student-detail-summary");
    const detailMajors = document.getElementById("student-detail-majors");
    const detailMinors = document.getElementById("student-detail-minors");
    const detailAdvisors = document.getElementById("student-detail-advisors");
    const detailEnrollments = document.getElementById("student-detail-enrollments");
    const enrollSelect = document.getElementById("student-enroll-section");
    const columns = [
      { key: "id", label: "Student ID" },
      { key: "name", label: "Name" },
      { key: "address", label: "Address" },
      { key: "gpa", label: "GPA", format: formatGpa },
    ];

    let students = [];
    let departments = [];
    let instructors = [];
    let sections = [];
    let majorsByStudent = new Map();
    let minorsByStudent = new Map();
    let advisorsByStudent = new Map();
    let enrollmentsByStudent = new Map();
    let editingId = null;
    let openStudentId = null;
    let loadFailed = false;
    let loaded = false;
    const beginLoad = createRequestGate();

    function rowsFor(map, id) {
      return map.get(String(id)) || [];
    }

    function paint() {
      if (!loaded) return;
      const nameQuery = nameSearch ? nameSearch.value.trim().toLowerCase() : "";
      const idQuery = idSearch ? idSearch.value.trim().toLowerCase() : "";
      const filtering = nameQuery !== "" || idQuery !== "";
      const visible = students.filter((student) => {
        const nameOk = !nameQuery || String(student.name ?? "").toLowerCase().includes(nameQuery);
        const idOk = !idQuery || String(student.id ?? "").toLowerCase().includes(idQuery);
        return nameOk && idOk;
      });
      if (loadFailed) {
        if (count) count.textContent = "Students could not be loaded.";
        setListMode(parts, "error", "Students could not be loaded.");
        clearNode(tbody);
        return;
      }
      if (count) {
        count.textContent = filtering
          ? `Showing ${visible.length} of ${students.length}`
          : plural(students.length, "student");
      }
      if (visible.length === 0) {
        setListMode(
          parts,
          "empty",
          students.length === 0 ? "No students are available." : "No students match your search."
        );
        clearNode(tbody);
        return;
      }
      setListMode(parts, "ready");
      fillTable(tbody, columns, visible, "", (student) => {
        const label = `${student.name} (ID ${student.id})`;
        return [
          actionButton("View", "btn", `View ${label}`, () => showDetail(student)),
          actionButton("Edit", "btn", `Edit ${label}`, () => openForm(student)),
          actionButton("Delete", "btn btn-danger", `Delete ${label}`, () => removeStudent(student)),
        ];
      });
    }

    function choiceItems() {
      fillChoices(
        majorOptions,
        departments.map((department) => ({ value: department.name, label: department.name })),
        new Set((editingId == null ? [] : rowsFor(majorsByStudent, editingId)).map((row) => row.departmentName))
      );
      fillChoices(
        minorOptions,
        departments.map((department) => ({ value: department.name, label: department.name })),
        new Set((editingId == null ? [] : rowsFor(minorsByStudent, editingId)).map((row) => row.departmentName))
      );
      const chosenAdvisor = editingId == null ? null : rowsFor(advisorsByStudent, editingId)[0];
      fillSelect(
        advisorSelect,
        instructors.map((instructor) => ({
          value: String(instructor.id),
          label: `${instructor.name} (${instructor.id})`,
        })),
        "No advisor"
      );
      if (advisorSelect) advisorSelect.value = chosenAdvisor ? String(chosenAdvisor.instructorId) : "";
    }

    function openForm(student) {
      editingId = student ? student.id : null;
      form.reset();
      clearInvalid(form);
      showFormError(formError, "");
      clearMessage();
      choiceItems();
      if (student) {
        if (dialogTitle) dialogTitle.textContent = "Edit student";
        idInput.value = student.id;
        nameInput.value = student.name ?? "";
        addressInput.value = student.address ?? "";
        gpaInput.value = student.gpa ?? "";
        idInput.disabled = true;
      } else {
        if (dialogTitle) dialogTitle.textContent = "Add student";
        idInput.disabled = false;
      }
      if (submitButton) submitButton.textContent = "Save";
      openDialog(dialog, student ? nameInput : idInput);
    }

    function readPayload() {
      clearInvalid(form);
      showFormError(formError, "");
      clearMessage();
      let id = null;
      if (editingId == null) {
        id = takeValue(readInteger(idInput, "Student ID"), formError);
        if (id == null) return null;
      }
      const name = takeValue(readRequiredText(nameInput, "Full name"), formError);
      if (name == null) return null;
      const address = takeValue(readRequiredText(addressInput, "Address"), formError);
      if (address == null) return null;
      const gpa = takeValue(readGpa(gpaInput), formError);
      if (gpa == null) return null;
      if (editingId == null) return { id, name, address, gpa };
      return { name, address, gpa };
    }

    async function reload() {
      const isCurrent = beginLoad();
      if (!loaded) {
        setListMode(parts, "loading");
        if (count) count.textContent = "Loading students...";
      }
      try {
        const [studentRows, departmentRows, instructorRows, sectionRows, majorRows, minorRows, advisorRows, enrollmentRows] = await Promise.all([
          apiGet("/api/students", signal),
          apiGet("/api/departments", signal),
          apiGet("/api/instructors", signal),
          apiGet("/api/sections", signal),
          apiGet("/api/majors", signal),
          apiGet("/api/minors", signal),
          apiGet("/api/advisors", signal),
          apiGet("/api/enrollments", signal),
        ]);
        if (signal.aborted || !isCurrent()) return;
        students = asList(studentRows);
        departments = asList(departmentRows);
        instructors = asList(instructorRows);
        sections = asList(sectionRows);
        majorsByStudent = groupBy(asList(majorRows), "studentId");
        minorsByStudent = groupBy(asList(minorRows), "studentId");
        advisorsByStudent = groupBy(asList(advisorRows), "studentId");
        enrollmentsByStudent = groupBy(asList(enrollmentRows), "studentId");
        loadFailed = false;
        loaded = true;
        paint();
        if (openStudentId != null) {
          const current = students.find((student) => student.id === openStudentId);
          if (current) showDetail(current);
          else if (detail) detail.hidden = true;
        }
      } catch (error) {
        if (signal.aborted || isAbort(error) || !isCurrent()) return;
        students = [];
        loadFailed = true;
        loaded = true;
        paint();
        throw error;
      }
    }

    function showDetail(student) {
      if (!detail) return;
      openStudentId = student.id;
      detail.hidden = false;
      if (detailTitle) {
        detailTitle.textContent = student.name;
        detailTitle.focus();
      }
      if (detailSummary) {
        detailSummary.textContent = `ID ${student.id} · ${student.address} · GPA ${formatGpa(student.gpa)}`;
      }
      renderLinkList(
        detailMajors,
        rowsFor(majorsByStudent, student.id),
        "No majors.",
        (row) => `/departments#department::${encodeURIComponent(row.departmentName)}`,
        (row) => row.departmentName
      );
      renderLinkList(
        detailMinors,
        rowsFor(minorsByStudent, student.id),
        "No minors.",
        (row) => `/departments#department::${encodeURIComponent(row.departmentName)}`,
        (row) => row.departmentName
      );
      renderLinkList(
        detailAdvisors,
        rowsFor(advisorsByStudent, student.id),
        "No academic advisor.",
        (row) => `/instructors#instructor-${row.instructorId}`,
        (row) => row.instructorName
      );
      const enrolled = rowsFor(enrollmentsByStudent, student.id);
      clearNode(detailEnrollments);
      if (!enrolled.length) {
        detailEnrollments.appendChild(el("p", "empty-message", "Not enrolled in any section."));
      } else {
        const list = el("ul", "plain-list");
        enrolled.forEach((row) => {
          const item = document.createElement("li");
          const link = document.createElement("a");
          link.className = "text-link";
          link.href = `/courses${courseHash(row.departmentName, row.courseNumber)}`;
          link.textContent = sectionLabelText(row);
          const remove = actionButton("Remove", "btn btn-danger", `Remove ${sectionLabelText(row)}`, () => removeEnrollment(row));
          item.append(link, document.createTextNode(" "), remove);
          list.appendChild(item);
        });
        detailEnrollments.appendChild(list);
      }
      const taken = new Set(enrolled.map((row) => `${row.departmentName}\u001f${row.courseNumber}\u001f${row.sectionId}`));
      fillSelect(
        enrollSelect,
        sections
          .filter((section) => !taken.has(`${section.departmentName}\u001f${section.courseNumber}\u001f${section.id}`))
          .map((section) => ({ value: sectionLabelKey(section), label: sectionLabelText(section) })),
        "Select a section"
      );
      detail.scrollIntoView({ block: "nearest" });
    }

    function sectionLabelKey(section) {
      return JSON.stringify({
        departmentName: section.departmentName,
        courseNumber: section.courseNumber,
        sectionId: section.id,
      });
    }

    async function removeEnrollment(row) {
      if (!window.confirm(`Remove ${sectionLabelText(row)}?`)) return;
      try {
        await apiDelete(
          `/api/enrollments/${pathSegment(row.departmentName)}/${row.courseNumber}/${row.sectionId}/${row.studentId}`,
          signal
        );
        await refreshAfterChange("Enrollment removed.", reload, signal);
      } catch (error) {
        handleError(error, { action: "delete", noun: "enrollment" });
      }
    }

    async function onSubmit() {
      if (form.dataset.submitting === "true") return;
      const payload = readPayload();
      if (!payload) return;
      const wasEditing = editingId != null;
      const url = wasEditing ? studentUrl(editingId) : "/api/students";
      const connections = {
        majors: checkedValues(majorOptions),
        minors: checkedValues(minorOptions),
        advisorIds: advisorSelect && advisorSelect.value ? [Number(advisorSelect.value)] : [],
      };
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        if (wasEditing) await apiPut(url, payload, signal);
        else await apiPost(url, payload, signal);
        if (signal.aborted) return;
        const savedId = wasEditing ? editingId : payload.id;
        editingId = savedId;
        idInput.disabled = true;
        await apiPut(`/api/students/${savedId}/connections`, connections, signal);
        if (signal.aborted) return;
        editingId = null;
        dialog.close();
        await refreshAfterChange(wasEditing ? "Student updated." : "Student added.", reload, signal);
      } catch (error) {
        handleError(error);
        if (notification && notification.textContent) showFormError(formError, notification.textContent);
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    async function removeStudent(student) {
      if (form.dataset.submitting === "true") return;
      const label = `${student.name} (ID ${student.id})`;
      if (!window.confirm(`Delete student ${label}? This cannot be undone.`)) return;
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        await apiDelete(studentUrl(student.id), signal);
        if (editingId === student.id) {
          editingId = null;
          if (dialog.open) dialog.close();
        }
        await refreshAfterChange("Student deleted.", reload, signal);
      } catch (error) {
        handleError(error, { action: "delete", noun: "student" });
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    bindDialog(dialog, form, formError, cancelButton);
    bindSubmit(form, onSubmit);
    form.addEventListener("input", (event) => {
      const target = event.target;
      if (target && target.removeAttribute) target.removeAttribute("aria-invalid");
    });
    const addButton = document.getElementById("add-student");
    if (addButton) addButton.addEventListener("click", () => openForm(null));
    bindLiveSearch(document.getElementById("student-search-form"), [nameSearch, idSearch], paint);
    const clearButton = document.getElementById("student-search-clear");
    if (clearButton) {
      clearButton.addEventListener("click", () => {
        if (nameSearch) nameSearch.value = "";
        if (idSearch) idSearch.value = "";
        paint();
      });
    }
    const enrollForm = document.getElementById("student-enroll-form");
    if (enrollForm) {
      enrollForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!enrollSelect || !enrollSelect.value || openStudentId == null) return;
        let section;
        try {
          section = JSON.parse(enrollSelect.value);
        } catch (error) {
          return;
        }
        try {
          await apiPost("/api/enrollments", {
            departmentName: section.departmentName,
            courseNumber: section.courseNumber,
            sectionId: section.sectionId,
            studentId: openStudentId,
          }, signal);
          await refreshAfterChange("Student enrolled.", reload, signal);
        } catch (error) {
          handleError(error);
        }
      });
    }
    const closeDetail = document.getElementById("student-detail-close");
    if (closeDetail && detail) {
      closeDetail.addEventListener("click", () => {
        openStudentId = null;
        detail.hidden = true;
      });
    }
    reload()
      .catch((error) => {
        if (!isAbort(error)) handleError(error);
      })
      .then(() => {
        if (signal.aborted) return;
        if (location.hash === "#add-student") openForm(null);
        const match = location.hash.match(/^#student-(\d+)$/);
        if (match) {
          const student = students.find((row) => String(row.id) === match[1]);
          if (student) showDetail(student);
        }
      });
  }

  function initCoursesPage(signal) {
    const form = document.getElementById("course-form");
    const dialog = document.getElementById("course-dialog");
    const tbody = document.getElementById("course-table-body");
    if (!form || !dialog || !tbody) return;

    const parts = {
      table: document.getElementById("course-table"),
      loading: document.getElementById("course-loading"),
      empty: document.getElementById("course-empty"),
      error: document.getElementById("course-error"),
    };
    const count = document.getElementById("course-count");
    const formError = document.getElementById("course-form-error");
    const titleSearch = document.getElementById("course-search-title");
    const numberSearch = document.getElementById("course-search-number");
    const departmentFilter = document.getElementById("course-department-filter");
    const submitButton = document.getElementById("course-submit");
    const cancelButton = document.getElementById("course-cancel");
    const dialogTitle = document.getElementById("course-dialog-title");
    const keyHint = document.getElementById("course-key-hint");
    const departmentHint = document.getElementById("course-department-hint");
    const departmentInput = document.getElementById("course-department");
    const numberInput = document.getElementById("course-number");
    const titleInput = document.getElementById("course-title");
    const creditsInput = document.getElementById("course-credits");
    const descriptionInput = document.getElementById("course-description");
    const originalDepartment = document.getElementById("course-original-department");
    const originalNumber = document.getElementById("course-original-number");
    const columns = [
      { key: "departmentName", label: "Department" },
      { key: "number", label: "Course Number" },
      { key: "title", label: "Course Title" },
      { key: "credits", label: "Credits" },
      { key: "description", label: "Description", className: "col-wrap" },
    ];

    let courses = [];
    let departments = [];
    let sections = [];
    let teaching = [];
    let enrollments = [];
    let students = [];
    let instructors = [];
    let editingKey = null;
    let openCourse = null;
    let loadFailed = false;
    let loaded = false;
    const beginLoad = createRequestGate();
    const sectionPanel = document.getElementById("course-sections");
    const sectionTitle = document.getElementById("course-sections-title");
    const sectionSummary = document.getElementById("course-sections-summary");
    const sectionList = document.getElementById("course-section-list");
    const sectionForm = document.getElementById("section-form");
    const sectionIdInput = document.getElementById("section-id");
    const sectionSemesterInput = document.getElementById("section-semester");
    const sectionYearInput = document.getElementById("section-year");
    const sectionInstructorInput = document.getElementById("section-instructor");

    function setEditingKey(key) {
      editingKey = key;
      if (originalDepartment) originalDepartment.value = key ? key.departmentName : "";
      if (originalNumber) originalNumber.value = key ? String(key.number) : "";
    }

    function fillDepartmentControls() {
      const items = departments.map((department) => ({
        value: department.name,
        label: department.name,
      }));
      if (departmentFilter) fillSelect(departmentFilter, items, "All departments");
      if (departmentInput) fillSelect(departmentInput, items, "Select a department");
      if (departmentHint) departmentHint.hidden = departments.length > 0 || editingKey != null;
    }

    function paint() {
      if (!loaded) return;
      const titleQuery = titleSearch ? titleSearch.value.trim().toLowerCase() : "";
      const numberQuery = numberSearch ? numberSearch.value.trim().toLowerCase() : "";
      const visible = courses.filter((course) => {
        const titleOk = !titleQuery || String(course.title ?? "").toLowerCase().includes(titleQuery);
        const numberOk = !numberQuery || String(course.number ?? "").toLowerCase().includes(numberQuery);
        return titleOk && numberOk;
      });
      if (loadFailed) {
        if (count) count.textContent = "Courses could not be loaded.";
        setListMode(parts, "error", "Courses could not be loaded.");
        clearNode(tbody);
        return;
      }
      if (count) {
        if (titleQuery || numberQuery) {
          count.textContent = `Showing ${visible.length} of ${courses.length}`;
        } else if (departmentFilter && departmentFilter.value) {
          count.textContent = `${plural(courses.length, "course")} in ${departmentFilter.value}`;
        } else {
          count.textContent = plural(courses.length, "course");
        }
      }
      if (visible.length === 0) {
        setListMode(
          parts,
          "empty",
          courses.length === 0 ? "No courses are available." : "No courses match your search."
        );
        clearNode(tbody);
        return;
      }
      setListMode(parts, "ready");
      fillTable(tbody, columns, visible, "", (course) => {
        const label = `${course.departmentName} ${course.number}`;
        return [
          actionButton("Sections", "btn", `Manage sections of ${label}`, () => showSections(course)),
          actionButton("Edit", "btn", `Edit ${label}`, () => openForm(course)),
          actionButton("Delete", "btn btn-danger", `Delete ${label}`, () => removeCourse(course)),
        ];
      }, null, (course) => ({
        "data-department": course.departmentName,
        "data-number": course.number,
      }));
    }

    function openForm(course) {
      form.reset();
      clearInvalid(form);
      showFormError(formError, "");
      clearMessage();
      if (course) {
        setEditingKey({ departmentName: course.departmentName, number: course.number });
        if (dialogTitle) dialogTitle.textContent = "Edit course";
        if (keyHint) keyHint.textContent = "Department name and course number identify this course and stay unchanged.";
        ensureOption(departmentInput, course.departmentName, course.departmentName);
        departmentInput.value = course.departmentName ?? "";
        numberInput.value = course.number ?? "";
        titleInput.value = course.title ?? "";
        creditsInput.value = course.credits ?? "";
        descriptionInput.value = course.description ?? "";
        departmentInput.disabled = true;
        numberInput.disabled = true;
      } else {
        setEditingKey(null);
        if (dialogTitle) dialogTitle.textContent = "Add course";
        if (keyHint) keyHint.textContent = "Department name and course number together are the primary key.";
        departmentInput.disabled = false;
        numberInput.disabled = false;
      }
      if (departmentHint) departmentHint.hidden = departments.length > 0 || editingKey != null;
      if (submitButton) submitButton.textContent = "Save";
      openDialog(dialog, course ? titleInput : departmentInput);
    }

    function readPayload() {
      clearInvalid(form);
      showFormError(formError, "");
      clearMessage();
      let departmentName = null;
      let number = null;
      if (editingKey == null) {
        departmentName = takeValue(readSelect(departmentInput, "Department name"), formError);
        if (departmentName == null) return null;
        number = takeValue(readInteger(numberInput, "Course number"), formError);
        if (number == null) return null;
      }
      const title = takeValue(readRequiredText(titleInput, "Course title"), formError);
      if (title == null) return null;
      const credits = takeValue(readPositiveInteger(creditsInput, "Credits"), formError);
      if (credits == null) return null;
      const description = takeValue(readRequiredText(descriptionInput, "Description"), formError);
      if (description == null) return null;
      if (editingKey == null) return { departmentName, number, title, credits, description };
      return { title, credits, description };
    }

    function courseSections(course) {
      return sections.filter((section) => (
        section.departmentName === course.departmentName
        && Number(section.courseNumber) === Number(course.number)
      ));
    }

    function teachingFor(section) {
      return teaching.find((row) => (
        row.departmentName === section.departmentName
        && Number(row.courseNumber) === Number(section.courseNumber)
        && Number(row.sectionId) === Number(section.id)
      ));
    }

    function rosterFor(section) {
      return enrollments.filter((row) => (
        row.departmentName === section.departmentName
        && Number(row.courseNumber) === Number(section.courseNumber)
        && Number(row.sectionId) === Number(section.id)
      ));
    }

    async function loadRelations() {
      const [sectionRows, teachingRows, enrollmentRows, studentRows, instructorRows] = await Promise.all([
        apiGet("/api/sections", signal),
        apiGet("/api/teaching", signal),
        apiGet("/api/enrollments", signal),
        apiGet("/api/students", signal),
        apiGet("/api/instructors", signal),
      ]);
      if (signal.aborted) return;
      sections = asList(sectionRows);
      teaching = asList(teachingRows);
      enrollments = asList(enrollmentRows);
      students = asList(studentRows);
      instructors = asList(instructorRows);
      if (sectionInstructorInput) {
        fillSelect(sectionInstructorInput, instructors.map((instructor) => ({
          value: String(instructor.id),
          label: `${instructor.name} (${instructor.id})`,
        })), "No instructor");
      }
      if (openCourse) {
        const current = courses.find((course) => (
          course.departmentName === openCourse.departmentName
          && Number(course.number) === Number(openCourse.number)
        ));
        if (current) showSections(current);
        else if (sectionPanel) sectionPanel.hidden = true;
      }
    }

    function showSections(course) {
      if (!sectionPanel || !sectionList) return;
      openCourse = { departmentName: course.departmentName, number: course.number, title: course.title };
      sectionPanel.hidden = false;
      if (sectionTitle) {
        sectionTitle.textContent = `${course.departmentName} ${course.number} · ${course.title}`;
        sectionTitle.focus();
      }
      const offered = courseSections(course);
      if (sectionSummary) {
        sectionSummary.textContent = offered.length
          ? `${plural(offered.length, "section")} for this course.`
          : "This course has no sections yet.";
      }
      clearNode(sectionList);
      offered.forEach((section) => {
        const card = el("article", "section-card");
        const assigned = teachingFor(section);
        const roster = rosterFor(section);
        const instructorField = document.createElement("div");
        instructorField.className = "inline-form";
        const select = document.createElement("select");
        fillSelect(select, instructors.map((instructor) => ({
          value: String(instructor.id),
          label: `${instructor.name} (${instructor.id})`,
        })), "No instructor");
        if (assigned) select.value = String(assigned.instructorId);
        const saveInstructor = actionButton(
          "Save",
          "btn",
          `Save instructor for section ${section.id}`,
          async () => {
            try {
              if (!select.value) {
                if (assigned) {
                  await apiDelete(
                    `/api/teaching/${pathSegment(section.departmentName)}/${section.courseNumber}/${section.id}`,
                    signal
                  );
                }
              } else if (assigned) {
                await apiPut(
                  `/api/teaching/${pathSegment(section.departmentName)}/${section.courseNumber}/${section.id}`,
                  { instructorId: Number(select.value) },
                  signal
                );
              } else {
                await apiPost("/api/teaching", {
                  departmentName: section.departmentName,
                  courseNumber: section.courseNumber,
                  sectionId: section.id,
                  instructorId: Number(select.value),
                }, signal);
              }
              await refreshAfterChange("Instructor assignment saved.", loadRelations, signal);
            } catch (error) {
              handleError(error);
            }
          }
        );
        instructorField.append(field("Instructor", select), saveInstructor);
        const rosterList = el("ul", "plain-list");
        if (!roster.length) rosterList.appendChild(el("li", "empty-message", "No students are enrolled."));
        roster.forEach((row) => {
          const item = document.createElement("li");
          const link = document.createElement("a");
          link.className = "text-link";
          link.href = `/students#student-${row.studentId}`;
          link.textContent = `${row.studentName} (${row.studentId})`;
          const remove = actionButton("Remove", "btn btn-danger", `Remove ${row.studentName}`, async () => {
            try {
              await apiDelete(
                `/api/enrollments/${pathSegment(row.departmentName)}/${row.courseNumber}/${row.sectionId}/${row.studentId}`,
                signal
              );
              await refreshAfterChange("Enrollment removed.", loadRelations, signal);
            } catch (error) {
              handleError(error);
            }
          });
          item.append(link, document.createTextNode(" "), remove);
          rosterList.appendChild(item);
        });
        const enroll = document.createElement("form");
        enroll.className = "inline-form";
        const studentSelect = document.createElement("select");
        studentSelect.setAttribute("aria-label", `Enroll a student in section ${section.id}`);
        const enrolledIds = new Set(roster.map((row) => String(row.studentId)));
        fillSelect(
          studentSelect,
          students
            .filter((student) => !enrolledIds.has(String(student.id)))
            .map((student) => ({ value: String(student.id), label: `${student.name} (${student.id})` })),
          "Select a student"
        );
        const enrollButton = document.createElement("button");
        enrollButton.type = "submit";
        enrollButton.className = "btn btn-primary";
        enrollButton.textContent = "Enroll";
        enroll.append(studentSelect, enrollButton);
        enroll.addEventListener("submit", async (event) => {
          event.preventDefault();
          if (!studentSelect.value) return;
          try {
            await apiPost("/api/enrollments", {
              departmentName: section.departmentName,
              courseNumber: section.courseNumber,
              sectionId: section.id,
              studentId: Number(studentSelect.value),
            }, signal);
            await refreshAfterChange("Student enrolled.", loadRelations, signal);
          } catch (error) {
            handleError(error);
          }
        });
        const removeSection = actionButton(
          "Delete section",
          "btn btn-danger",
          `Delete section ${section.id}`,
          async () => {
            if (!window.confirm(`Delete section ${section.id} of ${course.departmentName} ${course.number}? Its enrollments and teaching assignment will also be removed.`)) return;
            try {
              await apiDelete(
                `/api/sections/${pathSegment(section.departmentName)}/${section.courseNumber}/${section.id}`,
                signal
              );
              await refreshAfterChange("Section deleted.", loadRelations, signal);
            } catch (error) {
              handleError(error, { action: "delete", noun: "section" });
            }
          }
        );
        card.append(
          el("h3", null, `Section ${section.id} · ${section.semester} ${section.year}`),
          el("p", "hint", `${plural(roster.length, "student")} enrolled.`),
          instructorField,
          el("h4", null, "Enrolled students"),
          rosterList,
          enroll,
          removeSection
        );
        sectionList.appendChild(card);
      });
      if (sectionForm) sectionForm.reset();
      sectionPanel.scrollIntoView({ block: "nearest" });
    }

    function courseListUrl() {
      if (!departmentFilter || !departmentFilter.value) return "/api/courses";
      return `/api/courses?department=${pathSegment(departmentFilter.value)}`;
    }

    async function reload() {
      const isCurrent = beginLoad();
      if (!loaded) {
        setListMode(parts, "loading");
        if (count) count.textContent = "Loading courses...";
      }
      try {
        const rows = asList(await apiGet(courseListUrl(), signal));
        if (signal.aborted || !isCurrent()) return;
        courses = rows;
        loadFailed = false;
        loaded = true;
        paint();
      } catch (error) {
        if (signal.aborted || isAbort(error) || !isCurrent()) return;
        courses = [];
        loadFailed = true;
        loaded = true;
        paint();
        throw error;
      }
    }

    async function loadDepartments() {
      try {
        const rows = asList(await apiGet("/api/departments", signal));
        if (signal.aborted) return;
        departments = rows;
        fillDepartmentControls();
      } catch (error) {
        if (isAbort(error)) return;
        departments = [];
        fillDepartmentControls();
        if (departmentHint) {
          departmentHint.hidden = false;
          departmentHint.textContent = "Departments could not be loaded.";
        }
        handleError(error);
      }
    }

    async function onSubmit() {
      if (form.dataset.submitting === "true") return;
      const payload = readPayload();
      if (!payload) return;
      const wasEditing = editingKey != null;
      const key = editingKey;
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        if (wasEditing) await apiPut(courseUrl(key.departmentName, key.number), payload, signal);
        else await apiPost("/api/courses", payload, signal);
        if (signal.aborted) return;
        if (!wasEditing && departmentFilter && departmentFilter.value && payload.departmentName !== departmentFilter.value) {
          departmentFilter.value = payload.departmentName;
        }
        setEditingKey(null);
        dialog.close();
        await refreshAfterChange(wasEditing ? "Course updated." : "Course added.", reload, signal);
      } catch (error) {
        handleError(error);
        if (notification && notification.textContent) showFormError(formError, notification.textContent);
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    async function removeCourse(course) {
      if (form.dataset.submitting === "true") return;
      const label = `${course.departmentName} ${course.number} (${course.title})`;
      if (!window.confirm(`Delete course ${label}? This cannot be undone.`)) return;
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        await apiDelete(courseUrl(course.departmentName, course.number), signal);
        if (
          editingKey
          && editingKey.departmentName === course.departmentName
          && Number(editingKey.number) === Number(course.number)
        ) {
          setEditingKey(null);
          if (dialog.open) dialog.close();
        }
        await refreshAfterChange("Course deleted.", reload, signal);
      } catch (error) {
        handleError(error, { action: "delete", noun: "course" });
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    bindDialog(dialog, form, formError, cancelButton);
    bindSubmit(form, onSubmit);
    form.addEventListener("input", (event) => {
      const target = event.target;
      if (target && target.removeAttribute) target.removeAttribute("aria-invalid");
    });
    const addButton = document.getElementById("add-course");
    if (addButton) addButton.addEventListener("click", () => openForm(null));
    bindLiveSearch(
      document.getElementById("course-search-form"),
      [titleSearch, numberSearch],
      paint
    );
    if (departmentFilter) {
      departmentFilter.addEventListener("change", () => {
        reload().catch((error) => {
          if (!isAbort(error)) handleError(error);
        });
      });
    }
    const clearButton = document.getElementById("course-search-clear");
    if (clearButton) {
      clearButton.addEventListener("click", () => {
        if (titleSearch) titleSearch.value = "";
        if (numberSearch) numberSearch.value = "";
        if (departmentFilter && departmentFilter.value !== "") {
          departmentFilter.value = "";
          reload().catch((error) => {
            if (!isAbort(error)) handleError(error);
          });
          return;
        }
        paint();
      });
    }
    if (sectionForm) {
      sectionForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!openCourse) return;
        const id = readPositiveInteger(sectionIdInput, "Section ID");
        if (id == null) return;
        const semester = readRequiredText(sectionSemesterInput, "Semester");
        if (semester == null) return;
        const year = readPositiveInteger(sectionYearInput, "Year");
        if (year == null) return;
        try {
          await apiPost("/api/sections", {
            departmentName: openCourse.departmentName,
            courseNumber: openCourse.number,
            id,
            semester,
            year,
          }, signal);
          if (sectionInstructorInput && sectionInstructorInput.value) {
            await apiPost("/api/teaching", {
              departmentName: openCourse.departmentName,
              courseNumber: openCourse.number,
              sectionId: id,
              instructorId: Number(sectionInstructorInput.value),
            }, signal);
          }
          await refreshAfterChange("Section added.", loadRelations, signal);
        } catch (error) {
          handleError(error);
        }
      });
    }
    const closeSections = document.getElementById("course-sections-close");
    if (closeSections && sectionPanel) {
      closeSections.addEventListener("click", () => {
        openCourse = null;
        sectionPanel.hidden = true;
      });
    }
    loadDepartments();
    reload()
      .then(() => loadRelations())
      .catch((error) => {
        if (!isAbort(error)) handleError(error);
      })
      .then(() => {
        if (signal.aborted) return;
        if (location.hash === "#add-course") openForm(null);
        const target = readCourseHash();
        if (!target) return;
        const course = courses.find((row) => (
          row.departmentName === target.departmentName && Number(row.number) === target.number
        ));
        if (course) showSections(course);
      });
  }

  function initInstructorsPage(signal) {
    const form = document.getElementById("instructor-form");
    const dialog = document.getElementById("instructor-dialog");
    const tbody = document.getElementById("instructor-table-body");
    if (!form || !dialog || !tbody) return;

    const parts = {
      table: document.getElementById("instructor-table"),
      loading: document.getElementById("instructor-loading"),
      empty: document.getElementById("instructor-empty"),
      error: document.getElementById("instructor-error"),
    };
    const count = document.getElementById("instructor-count");
    const formError = document.getElementById("instructor-form-error");
    const nameSearch = document.getElementById("instructor-search");
    const idSearch = document.getElementById("instructor-search-id");
    const submitButton = document.getElementById("instructor-submit");
    const cancelButton = document.getElementById("instructor-cancel");
    const dialogTitle = document.getElementById("instructor-dialog-title");
    const idInput = document.getElementById("instructor-id");
    const nameInput = document.getElementById("instructor-name");
    const addressInput = document.getElementById("instructor-address");
    const emailInput = document.getElementById("instructor-email");
    const departmentInput = document.getElementById("instructor-department");
    const panel = document.getElementById("instructor-detail");
    const detailTitle = document.getElementById("instructor-detail-title");
    const detailSummary = document.getElementById("instructor-detail-summary");
    const coursesNode = document.getElementById("instructor-courses");
    const adviseeNode = document.getElementById("instructor-advisees");
    const teachSelect = document.getElementById("instructor-teach-section");
    const adviseSelect = document.getElementById("instructor-advise-student");
    const columns = [
      { key: "id", label: "Instructor ID" },
      { key: "name", label: "Name" },
      { key: "address", label: "Address" },
      {
        key: "email",
        label: "Email",
        render(cell, value) {
          if (value == null || value === "") {
            cell.textContent = "—";
            return;
          }
          const link = document.createElement("a");
          link.href = `mailto:${value}`;
          link.textContent = String(value);
          cell.appendChild(link);
        },
      },
    ];

    let instructors = [];
    let departments = [];
    let assignments = [];
    let teaching = [];
    let advisors = [];
    let sections = [];
    let students = [];
    let editingId = null;
    let openInstructorId = null;
    let loadFailed = false;
    let loaded = false;
    const beginLoad = createRequestGate();

    function paint() {
      if (!loaded) return;
      const nameQuery = nameSearch ? nameSearch.value.trim().toLowerCase() : "";
      const idQuery = idSearch ? idSearch.value.trim().toLowerCase() : "";
      const filtering = nameQuery !== "" || idQuery !== "";
      const visible = instructors.filter((instructor) => {
        const nameOk = !nameQuery || String(instructor.name ?? "").toLowerCase().includes(nameQuery);
        const idOk = !idQuery || String(instructor.id ?? "").toLowerCase().includes(idQuery);
        return nameOk && idOk;
      });
      if (loadFailed) {
        if (count) count.textContent = "Instructors could not be loaded.";
        setListMode(parts, "error", "Instructors could not be loaded.");
        clearNode(tbody);
        return;
      }
      if (count) {
        count.textContent = filtering
          ? `Showing ${visible.length} of ${instructors.length}`
          : plural(instructors.length, "instructor");
      }
      if (visible.length === 0) {
        setListMode(
          parts,
          "empty",
          instructors.length === 0 ? "No instructors are available." : "No instructors match your search."
        );
        clearNode(tbody);
        return;
      }
      setListMode(parts, "ready");
      fillTable(tbody, columns, visible, "", (instructor) => {
        const label = `${instructor.name} (ID ${instructor.id})`;
        return [
          actionButton("Details", "btn", `View details for ${label}`, () => showDetails(instructor)),
          actionButton("Edit", "btn", `Edit ${label}`, () => openForm(instructor)),
          actionButton("Delete", "btn btn-danger", `Delete ${label}`, () => removeInstructor(instructor)),
        ];
      });
    }

    function openForm(instructor) {
      editingId = instructor ? instructor.id : null;
      form.reset();
      clearInvalid(form);
      showFormError(formError, "");
      clearMessage();
      if (instructor) {
        if (dialogTitle) dialogTitle.textContent = "Edit instructor";
        idInput.value = instructor.id;
        nameInput.value = instructor.name ?? "";
        addressInput.value = instructor.address ?? "";
        emailInput.value = instructor.email ?? "";
        const assignment = assignments.find((row) => row.instructorId === instructor.id);
        fillDepartmentSelect(assignment ? assignment.departmentName : "");
        idInput.disabled = true;
      } else {
        if (dialogTitle) dialogTitle.textContent = "Add instructor";
        fillDepartmentSelect("");
        idInput.disabled = false;
      }
      if (submitButton) submitButton.textContent = "Save";
      openDialog(dialog, instructor ? nameInput : idInput);
    }

    function readPayload() {
      clearInvalid(form);
      showFormError(formError, "");
      clearMessage();
      let id = null;
      if (editingId == null) {
        id = takeValue(readInteger(idInput, "Instructor ID"), formError);
        if (id == null) return null;
      }
      const name = takeValue(readRequiredText(nameInput, "Full name"), formError);
      if (name == null) return null;
      const address = takeValue(readRequiredText(addressInput, "Address"), formError);
      if (address == null) return null;
      const email = takeValue(readEmail(emailInput), formError);
      if (email == null) return null;
      if (editingId == null) return { id, name, address, email };
      return { name, address, email };
    }

    function fillDepartmentSelect(selected) {
      if (!departmentInput) return;
      fillSelect(
        departmentInput,
        departments.map((department) => ({ value: department.name, label: department.name })),
        "No department"
      );
      departmentInput.value = selected || "";
    }

    function showDetails(instructor) {
      if (!panel) return;
      openInstructorId = instructor.id;
      panel.hidden = false;
      if (detailTitle) {
        detailTitle.textContent = instructor.name;
        detailTitle.focus();
      }
      const assignment = assignments.find((row) => row.instructorId === instructor.id);
      if (detailSummary) {
        detailSummary.textContent = assignment
          ? `Department affiliation: ${assignment.departmentName}`
          : "No department affiliation.";
      }
      const taught = teaching.filter((row) => row.instructorId === instructor.id);
      clearNode(coursesNode);
      if (!taught.length) {
        coursesNode.appendChild(el("p", "empty-message", "No teaching assignments."));
      } else {
        const list = el("ul", "plain-list");
        taught.forEach((row) => {
          const item = document.createElement("li");
          const link = document.createElement("a");
          link.className = "text-link";
          link.href = `/courses${courseHash(row.departmentName, row.courseNumber)}`;
          link.textContent = sectionLabelText(row);
          const remove = actionButton("Remove", "btn btn-danger", `Remove ${sectionLabelText(row)}`, async () => {
            try {
              await apiDelete(
                `/api/teaching/${pathSegment(row.departmentName)}/${row.courseNumber}/${row.sectionId}`,
                signal
              );
              await refreshAfterChange("Teaching assignment removed.", reload, signal);
            } catch (error) {
              handleError(error);
            }
          });
          item.append(link, document.createTextNode(" "), remove);
          list.appendChild(item);
        });
        coursesNode.appendChild(list);
      }
      const taughtKeys = new Set(teaching.map((row) => `${row.departmentName}\u001f${row.courseNumber}\u001f${row.sectionId}`));
      fillSelect(
        teachSelect,
        sections
          .filter((section) => !taughtKeys.has(`${section.departmentName}\u001f${section.courseNumber}\u001f${section.id}`))
          .map((section) => ({ value: JSON.stringify({
            departmentName: section.departmentName,
            courseNumber: section.courseNumber,
            sectionId: section.id,
          }), label: sectionLabelText(section) })),
        "Select a section"
      );
      const advisees = advisors.filter((row) => row.instructorId === instructor.id);
      clearNode(adviseeNode);
      if (!advisees.length) {
        adviseeNode.appendChild(el("p", "empty-message", "No advisees."));
      } else {
        const list = el("ul", "plain-list");
        advisees.forEach((row) => {
          const item = document.createElement("li");
          const link = document.createElement("a");
          link.className = "text-link";
          link.href = `/students#student-${row.studentId}`;
          link.textContent = `${row.studentName} (${row.studentId})`;
          const remove = actionButton("Remove", "btn btn-danger", `Remove ${row.studentName}`, async () => {
            try {
              await apiDelete(`/api/advisors/${row.studentId}/${row.instructorId}`, signal);
              await refreshAfterChange("Advisee removed.", reload, signal);
            } catch (error) {
              handleError(error);
            }
          });
          item.append(link, document.createTextNode(" "), remove);
          list.appendChild(item);
        });
        adviseeNode.appendChild(list);
      }
      const adviseeIds = new Set(advisees.map((row) => String(row.studentId)));
      fillSelect(
        adviseSelect,
        students
          .filter((student) => !adviseeIds.has(String(student.id)))
          .map((student) => ({ value: String(student.id), label: `${student.name} (${student.id})` })),
        "Select a student"
      );
      panel.scrollIntoView({ block: "nearest" });
    }

    async function reload() {
      const isCurrent = beginLoad();
      if (!loaded) {
        setListMode(parts, "loading");
        if (count) count.textContent = "Loading instructors...";
      }
      try {
        const [instructorRows, departmentRows, assignmentRows, teachingRows, advisorRows, sectionRows, studentRows] = await Promise.all([
          apiGet("/api/instructors", signal),
          apiGet("/api/departments", signal),
          apiGet("/api/assignments", signal),
          apiGet("/api/teaching", signal),
          apiGet("/api/advisors", signal),
          apiGet("/api/sections", signal),
          apiGet("/api/students", signal),
        ]);
        if (signal.aborted || !isCurrent()) return;
        instructors = asList(instructorRows);
        departments = asList(departmentRows);
        assignments = asList(assignmentRows);
        teaching = asList(teachingRows);
        advisors = asList(advisorRows);
        sections = asList(sectionRows);
        students = asList(studentRows);
        loadFailed = false;
        loaded = true;
        paint();
        if (openInstructorId != null) {
          const current = instructors.find((row) => row.id === openInstructorId);
          if (current) showDetails(current);
          else if (panel) panel.hidden = true;
        }
      } catch (error) {
        if (signal.aborted || isAbort(error) || !isCurrent()) return;
        instructors = [];
        loadFailed = true;
        loaded = true;
        paint();
        throw error;
      }
    }

    async function onSubmit() {
      if (form.dataset.submitting === "true") return;
      const payload = readPayload();
      if (!payload) return;
      const wasEditing = editingId != null;
      const url = wasEditing ? `/api/instructors/${editingId}` : "/api/instructors";
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        if (wasEditing) await apiPut(url, payload, signal);
        else await apiPost(url, payload, signal);
        if (signal.aborted) return;
        const savedId = wasEditing ? editingId : payload.id;
        await apiPut(`/api/instructors/${savedId}/department`, {
          departmentName: departmentInput ? departmentInput.value : "",
        }, signal);
        if (signal.aborted) return;
        editingId = null;
        dialog.close();
        await refreshAfterChange(wasEditing ? "Instructor updated." : "Instructor added.", reload, signal);
      } catch (error) {
        handleError(error);
        if (notification && notification.textContent) showFormError(formError, notification.textContent);
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    async function removeInstructor(instructor) {
      if (form.dataset.submitting === "true") return;
      const label = `${instructor.name} (ID ${instructor.id})`;
      if (!window.confirm(`Delete instructor ${label}? This cannot be undone.`)) return;
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        await apiDelete(`/api/instructors/${instructor.id}`, signal);
        if (editingId === instructor.id) {
          editingId = null;
          if (dialog.open) dialog.close();
        }
        if (openInstructorId === instructor.id && panel) {
          openInstructorId = null;
          panel.hidden = true;
        }
        await refreshAfterChange("Instructor deleted.", reload, signal);
      } catch (error) {
        handleError(error, { action: "delete", noun: "instructor" });
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    bindDialog(dialog, form, formError, cancelButton);
    bindSubmit(form, onSubmit);
    form.addEventListener("input", (event) => {
      const target = event.target;
      if (target && target.removeAttribute) target.removeAttribute("aria-invalid");
    });
    const addButton = document.getElementById("add-instructor");
    if (addButton) addButton.addEventListener("click", () => openForm(null));
    bindLiveSearch(document.getElementById("instructor-search-form"), [nameSearch, idSearch], paint);
    const clearButton = document.getElementById("instructor-search-clear");
    if (clearButton) {
      clearButton.addEventListener("click", () => {
        if (nameSearch) nameSearch.value = "";
        if (idSearch) idSearch.value = "";
        paint();
      });
    }
    const closeDetail = document.getElementById("instructor-detail-close");
    if (closeDetail && panel) {
      closeDetail.addEventListener("click", () => {
        openInstructorId = null;
        panel.hidden = true;
      });
    }
    const teachForm = document.getElementById("instructor-teach-form");
    if (teachForm) {
      teachForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!teachSelect || !teachSelect.value || openInstructorId == null) return;
        let section;
        try {
          section = JSON.parse(teachSelect.value);
        } catch (error) {
          return;
        }
        try {
          await apiPost("/api/teaching", {
            departmentName: section.departmentName,
            courseNumber: section.courseNumber,
            sectionId: section.sectionId,
            instructorId: openInstructorId,
          }, signal);
          await refreshAfterChange("Teaching assignment added.", reload, signal);
        } catch (error) {
          handleError(error);
        }
      });
    }
    const adviseForm = document.getElementById("instructor-advise-form");
    if (adviseForm) {
      adviseForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!adviseSelect || !adviseSelect.value || openInstructorId == null) return;
        try {
          await apiPost("/api/advisors", {
            studentId: Number(adviseSelect.value),
            instructorId: openInstructorId,
          }, signal);
          await refreshAfterChange("Advisee added.", reload, signal);
        } catch (error) {
          handleError(error);
        }
      });
    }
    reload()
      .catch((error) => {
        if (!isAbort(error)) handleError(error);
      })
      .then(() => {
        if (signal.aborted) return;
        if (location.hash === "#add-instructor") openForm(null);
        const match = location.hash.match(/^#instructor-(\d+)$/);
        if (match) {
          const instructor = instructors.find((row) => String(row.id) === match[1]);
          if (instructor) showDetails(instructor);
        }
      });
  }

  function initDepartmentsPage(signal) {
    const form = document.getElementById("department-form");
    const dialog = document.getElementById("department-dialog");
    const tbody = document.getElementById("department-table-body");
    if (!form || !dialog || !tbody) return;

    const parts = {
      table: document.getElementById("department-table"),
      loading: document.getElementById("department-loading"),
      empty: document.getElementById("department-empty"),
      error: document.getElementById("department-error"),
    };
    const count = document.getElementById("department-count");
    const formError = document.getElementById("department-form-error");
    const search = document.getElementById("department-search");
    const submitButton = document.getElementById("department-submit");
    const cancelButton = document.getElementById("department-cancel");
    const dialogTitle = document.getElementById("department-dialog-title");
    const nameInput = document.getElementById("department-name");
    const locationInput = document.getElementById("department-location");
    const chairInput = document.getElementById("department-chair");
    const detail = document.getElementById("department-detail");
    const detailTitle = document.getElementById("department-detail-title");
    const detailSummary = document.getElementById("department-detail-summary");
    const columns = [
      { key: "name", label: "Name" },
      { key: "location", label: "Location" },
      { key: "chair", label: "Chair" },
    ];

    let departments = [];
    let courses = [];
    let assignments = [];
    let majors = [];
    let minors = [];
    let editingName = null;
    let openName = null;
    let loadFailed = false;
    let loaded = false;
    const beginLoad = createRequestGate();

    function paint() {
      if (!loaded) return;
      const query = search ? search.value.trim().toLowerCase() : "";
      const visible = departments.filter((department) => (
        !query || String(department.name ?? "").toLowerCase().includes(query)
      ));
      if (loadFailed) {
        if (count) count.textContent = "Departments could not be loaded.";
        setListMode(parts, "error", "Departments could not be loaded.");
        clearNode(tbody);
        return;
      }
      if (count) {
        count.textContent = query
          ? `Showing ${visible.length} of ${departments.length}`
          : plural(departments.length, "department");
      }
      if (visible.length === 0) {
        setListMode(
          parts,
          "empty",
          departments.length === 0 ? "No departments are available." : "No departments match your search."
        );
        clearNode(tbody);
        return;
      }
      setListMode(parts, "ready");
      fillTable(tbody, columns, visible, "", (department) => {
        const label = department.name;
        return [
          actionButton("View", "btn", `View ${label}`, () => showDetail(department)),
          actionButton("Edit", "btn", `Edit ${label}`, () => openForm(department)),
          actionButton("Delete", "btn btn-danger", `Delete ${label}`, () => removeDepartment(department)),
        ];
      });
    }

    function openForm(department) {
      editingName = department ? department.name : null;
      form.reset();
      clearInvalid(form);
      showFormError(formError, "");
      clearMessage();
      if (department) {
        if (dialogTitle) dialogTitle.textContent = "Edit department";
        nameInput.value = department.name ?? "";
        locationInput.value = department.location ?? "";
        chairInput.value = department.chair ?? "";
        nameInput.disabled = true;
      } else {
        if (dialogTitle) dialogTitle.textContent = "Add department";
        nameInput.disabled = false;
      }
      openDialog(dialog, department ? locationInput : nameInput);
    }

    function showDetail(department) {
      if (!detail) return;
      openName = department.name;
      detail.hidden = false;
      if (detailTitle) {
        detailTitle.textContent = department.name;
        detailTitle.focus();
      }
      if (detailSummary) {
        detailSummary.textContent = `${department.location} · Chair: ${department.chair}`;
      }
      renderLinkList(
        document.getElementById("department-courses"),
        courses.filter((course) => course.departmentName === department.name),
        "No courses.",
        (course) => `/courses${courseHash(course.departmentName, course.number)}`,
        (course) => `${course.number} · ${course.title}`
      );
      renderLinkList(
        document.getElementById("department-instructors"),
        assignments.filter((row) => row.departmentName === department.name),
        "No instructors.",
        (row) => `/instructors#instructor-${row.instructorId}`,
        (row) => `${row.instructorName} (${row.instructorId})`
      );
      renderLinkList(
        document.getElementById("department-majors"),
        majors.filter((row) => row.departmentName === department.name),
        "No students majoring.",
        (row) => `/students#student-${row.studentId}`,
        (row) => `${row.studentName} (${row.studentId})`
      );
      renderLinkList(
        document.getElementById("department-minors"),
        minors.filter((row) => row.departmentName === department.name),
        "No students minoring.",
        (row) => `/students#student-${row.studentId}`,
        (row) => `${row.studentName} (${row.studentId})`
      );
      detail.scrollIntoView({ block: "nearest" });
    }

    async function reload() {
      const isCurrent = beginLoad();
      if (!loaded) setListMode(parts, "loading");
      try {
        const [departmentRows, courseRows, assignmentRows, majorRows, minorRows] = await Promise.all([
          apiGet("/api/departments", signal),
          apiGet("/api/courses", signal),
          apiGet("/api/assignments", signal),
          apiGet("/api/majors", signal),
          apiGet("/api/minors", signal),
        ]);
        if (signal.aborted || !isCurrent()) return;
        departments = asList(departmentRows);
        courses = asList(courseRows);
        assignments = asList(assignmentRows);
        majors = asList(majorRows);
        minors = asList(minorRows);
        loadFailed = false;
        loaded = true;
        paint();
        if (openName) {
          const current = departments.find((row) => row.name === openName);
          if (current) showDetail(current);
          else if (detail) detail.hidden = true;
        }
      } catch (error) {
        if (signal.aborted || isAbort(error) || !isCurrent()) return;
        departments = [];
        loadFailed = true;
        loaded = true;
        paint();
        throw error;
      }
    }

    async function onSubmit() {
      if (form.dataset.submitting === "true") return;
      clearInvalid(form);
      showFormError(formError, "");
      const location = takeValue(readRequiredText(locationInput, "Location"), formError);
      if (location == null) return;
      const chair = takeValue(readRequiredText(chairInput, "Chair"), formError);
      if (chair == null) return;
      let name = editingName;
      if (editingName == null) {
        name = takeValue(readRequiredText(nameInput, "Name"), formError);
        if (name == null) return;
      }
      setSubmitting(form, submitButton, cancelButton, true);
      try {
        if (editingName == null) {
          await apiPost("/api/departments", { name, location, chair }, signal);
        } else {
          await apiPut(`/api/departments/${pathSegment(editingName)}`, { location, chair }, signal);
        }
        if (signal.aborted) return;
        const wasEditing = editingName != null;
        editingName = null;
        dialog.close();
        await refreshAfterChange(wasEditing ? "Department updated." : "Department added.", reload, signal);
      } catch (error) {
        handleError(error);
        if (notification && notification.textContent) showFormError(formError, notification.textContent);
      } finally {
        if (!signal.aborted) setSubmitting(form, submitButton, cancelButton, false);
      }
    }

    async function removeDepartment(department) {
      if (!window.confirm(`Delete department ${department.name}? This cannot be undone.`)) return;
      try {
        await apiDelete(`/api/departments/${pathSegment(department.name)}`, signal);
        if (openName === department.name && detail) {
          openName = null;
          detail.hidden = true;
        }
        await refreshAfterChange("Department deleted.", reload, signal);
      } catch (error) {
        handleError(error, { action: "delete", noun: "department" });
      }
    }

    bindDialog(dialog, form, formError, cancelButton);
    bindSubmit(form, onSubmit);
    const addButton = document.getElementById("add-department");
    if (addButton) addButton.addEventListener("click", () => openForm(null));
    bindLiveSearch(document.getElementById("department-search-form"), [search], paint);
    const clearButton = document.getElementById("department-search-clear");
    if (clearButton) {
      clearButton.addEventListener("click", () => {
        if (search) search.value = "";
        paint();
      });
    }
    const closeDetail = document.getElementById("department-detail-close");
    if (closeDetail && detail) {
      closeDetail.addEventListener("click", () => {
        openName = null;
        detail.hidden = true;
      });
    }
    reload()
      .catch((error) => {
        if (!isAbort(error)) handleError(error);
      })
      .then(() => {
        if (signal.aborted || !location.hash.startsWith("#department::")) return;
        const name = decodeURIComponent(location.hash.slice("#department::".length));
        const department = departments.find((row) => row.name === name);
        if (department) showDetail(department);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();