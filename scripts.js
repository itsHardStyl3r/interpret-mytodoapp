"use strict"
let todoList = []; //declares a new array for Your todo list

// let initList = function () {
//     let savedList = window.localStorage.getItem("todos");
//     if (savedList != null) todoList = JSON.parse(savedList); else todoList.push({
//             title: "Learn JS",
//             description: "Create a demo application for my TODO's",
//             place: "445",
//             category: '',
//             dueDate: new Date(2024, 10, 16)
//         }, {
//             title: "Lecture test",
//             description: "Quick test from the first three lectures",
//             place: "F6",
//             category: '',
//             dueDate: new Date(2024, 10, 17)
//         }
//     );
// }

//initList();

const JSONBIN_API_KEY = (window.CONFIG && window.CONFIG.jsonbin_api_key) || "";
const JSONBIN_BIN_ID = (window.CONFIG && window.CONFIG.jsonbin_bin_id) || "";
const JSONBIN_BIN_VERSION = (window.CONFIG && window.CONFIG.jsonbin_bin_version) || "";

let req = new XMLHttpRequest();

req.onreadystatechange = () => {
    if (req.readyState !== 4) return;
    if (req.status !== 200) {
        console.error("Error fetching", req.status);
        return;
    }
    let parsed = JSON.parse(req.responseText);
    todoList = parsed.record;
    updateTodoList();
};

req.open("GET", "https://api.jsonbin.io/v3/b/" + JSONBIN_BIN_ID + "/" + JSONBIN_BIN_VERSION, true);
req.setRequestHeader("X-Master-Key", JSONBIN_API_KEY);
req.send();

async function saveToJSON() {
    try {
        const res = await fetch("https://api.jsonbin.io/v3/b/" + JSONBIN_BIN_ID, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "X-Master-Key": JSONBIN_API_KEY
            },
            body: JSON.stringify(todoList)
        });
        const data = await res.json();
        todoList = data.record.slice();
    } catch (err) {
        console.warn("Nie udało się zapisać do jsonbin", err);
    }
}

let updateTodoList = function () {
    const filterInput = document.getElementById("inputSearch");
    const filterValue = (filterInput && filterInput.value) ? filterInput.value.trim().toLowerCase() : "";

    const fromInput = document.getElementById("filterFromDate");
    const toInput = document.getElementById("filterToDate");
    const fromDate = (fromInput && fromInput.value) ? new Date(fromInput.value) : null;
    const toDate = (toInput && toInput.value) ? new Date(toInput.value) : null;

    const tbody = document.getElementById("todoTableBody");
    if (!tbody) {
        console.error("Brak elementu tbody o id `todoTableBody`");
        return;
    }

    tbody.innerHTML = "";

    const mapped = todoList.map((item, idx) => ({item, idx}));

    const filtered = mapped.filter(({item}) => {
        const title = (item.title || "").toLowerCase();
        const description = (item.description || "").toLowerCase();
        const place = (item.place || "").toLowerCase();
        const category = (item.category || "").toLowerCase();

        if (filterValue) {
            const combined = (title + " " + description + " " + place + " " + category);
            if (!combined.includes(filterValue)) return false;
        }

        const itemDue = item.dueDate ? new Date(item.dueDate) : null;
        if (fromDate) {
            if (!itemDue) return false;
            if (itemDue < new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate())) return false;
        }
        if (toDate) {
            if (!itemDue) return false;
            if (itemDue > new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate(), 23, 59, 59, 999)) return false;
        }
        return true;
    });

    filtered.forEach(({item, idx}) => {
        const title = item.title || "";
        const description = item.description || "";
        const place = item.place || "";
        const category = item.category || "";
        const dueDate = item.dueDate ? item.dueDate.substring(0, 10) : "";

        const row = document.createElement("tr");
        [title, description, place, dueDate, category].forEach(text => {
            const td = document.createElement("td");
            td.textContent = text;
            row.appendChild(td);
        });

        const delTd = document.createElement("td");
        const delBtn = document.createElement("button");
        delBtn.innerText = "Usuń";
        delBtn.className = "btn btn-outline-danger btn-sm";
        delBtn.addEventListener("click", async () => {
            await deleteTodo(idx);
        });
        delTd.appendChild(delBtn);
        row.appendChild(delTd);

        tbody.appendChild(row);
    });
};

//setInterval(updateTodoList, 1000);

let deleteTodo = async function (index) {
    todoList.splice(index, 1);
    await saveToJSON();
    updateTodoList();
}

let addTodo = async function () {
    const inputTitle = document.getElementById("inputTitle");
    const inputDescription = document.getElementById("inputDescription");
    const inputPlace = document.getElementById("inputPlace");
    const inputDate = document.getElementById("inputDate");

    const newTitle = inputTitle.value;
    const newDescription = inputDescription.value;
    const newPlace = inputPlace.value;
    const newDate = new Date(inputDate.value);

    const category = await geminiCategory(newTitle, newDescription);

    let newTodo = {
        title: newTitle, description: newDescription, place: newPlace, category: category || '', dueDate: newDate
    };
    todoList.push(newTodo);
    // window.localStorage.setItem("todos", JSON.stringify(todoList));
    await saveToJSON();
    updateTodoList();
}

const GEMINI_API_KEY = (window.CONFIG && window.CONFIG.gemini_api_key) || "";

async function geminiCategory(title, description) {
    const categories = ["uczelnia", "prywatne", "praca", "opieka", "zakupy", "inne", "zdrowie", "finanse", "spotkania", "podróże", "nauka", "rozrywka", "sport", "kultura", "rodzina", "dom"];
    const prompt = `Masz nowy task to-do: \nTytuł: ${title}\nOpis: ${description}\n.Z wybranych kategorii: ${categories.join("; ")}. Przypisz najbardziej odpowiednią kategorię do tego zadania. Odpowiedz tylko nazwą kategorii. Jeśli żadna kategoria nie pasuje odpowiedz "inne".`;
    const payload = {contents: [{parts: [{text: prompt}]}]};

    try {
        const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": GEMINI_API_KEY
            },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        let text = '';
        if (data && Array.isArray(data.candidates) && data.candidates.length > 0) {
            const cand = data.candidates[0];
            if (cand.content && Array.isArray(cand.content.parts)) {
                text = cand.content.parts.map(p => p.text || "").join(" ").trim();
            }
        }
        return text || "inne";
    } catch (err) {
        console.warn("Błąd klasyfikacji:", err);
        return "inne";
    }
}