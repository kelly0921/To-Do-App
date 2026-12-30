const form = document.getElementById('form');
const textInput = document.getElementById('textInput');
const dateInput = document.getElementById('dateInput');
const textarea = document.getElementById('textarea');
const msg = document.getElementById('msg');
const tasks = document.getElementById('tasks');
let data = [];
let editingIndex = null;
let storageReadable = true;

const resetForm = () => {
    form.reset();
    editingIndex = null;
    msg.textContent = '';
};

const saveData = (next) => {
    if (!storageReadable) {
        msg.textContent = 'Saved tasks could not be read. Export or recover browser storage before saving.';
        return false;
    }
    try {
        localStorage.setItem('data', JSON.stringify(next));
    } catch {
        msg.textContent = 'Tasks could not be saved. Your previous saved tasks are unchanged.';
        return false;
    }
    data = next;
    return true;
};

const createTasks = () => {
    tasks.replaceChildren();
    data.forEach((task, index) => {
        const card = document.createElement('div');
        card.id = String(index);
        // The template contains only fixed controls. Saved user fields are assigned as text.
        card.innerHTML = '<span class="fw-bold"></span><span class="small text-secondary"></span><p></p>' +
            '<span class="options"><i onclick="editTask(this)" data-bs-toggle="modal" data-bs-target="#form" class="fas fa-edit" role="button" aria-label="Edit task"></i>' +
            '<i onclick="deleteTask(this)" class="fas fa-trash-alt" role="button" aria-label="Delete task"></i></span>';
        card.children[0].textContent = task.text;
        card.children[1].textContent = task.date;
        card.children[2].textContent = task.description;
        tasks.appendChild(card);
    });
};

const deleteTask = (control) => {
    const index = Number(control.parentElement.parentElement.id);
    if (saveData(data.filter((_, position) => position !== index))) createTasks();
};

const editTask = (control) => {
    editingIndex = Number(control.parentElement.parentElement.id);
    const task = data[editingIndex];
    textInput.value = task.text;
    dateInput.value = task.date;
    textarea.value = task.description;
    msg.textContent = '';
};

form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!textInput.value.trim()) {
        msg.textContent = 'Task cannot be blank';
        return;
    }
    const task = { ...(editingIndex === null ? {} : data[editingIndex]),
        text: textInput.value, date: dateInput.value, description: textarea.value };
    const next = data.slice();
    if (editingIndex === null) next.push(task);
    else next[editingIndex] = task;
    if (!saveData(next)) return;
    createTasks();
    resetForm(); // Clear the committed draft before Bootstrap's closing transition.
    bootstrap.Modal.getOrCreateInstance(form).hide();
});
form.addEventListener('hidden.bs.modal', resetForm);
document.getElementById('addNew').addEventListener('click', resetForm);

try {
    data = JSON.parse(localStorage.getItem('data')) || [];
    if (!Array.isArray(data) || data.some(task => !task || typeof task !== 'object')) throw new Error('Invalid saved tasks');
} catch {
    storageReadable = false;
    data = [];
}
createTasks();
