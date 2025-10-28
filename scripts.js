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
    let todoListDiv = document.getElementById("todoListView");
    let filterInput = document.getElementById("inputSearch");

    while (todoListDiv.firstChild) todoListDiv.removeChild(todoListDiv.firstChild);
    for (let todo in todoList) {
        if ((filterInput.value === "") || (todoList[todo].title.includes(filterInput.value)) || (todoList[todo].description.includes(filterInput.value))) {
            let newElement = document.createElement("p");
            let newContent = document.createTextNode(todoList[todo].title + " " + todoList[todo].description);
            newElement.appendChild(newContent);
            todoListDiv.appendChild(newElement);

            let newDeleteButton = document.createElement("input");
            newDeleteButton.type = "button";
            newDeleteButton.value = "x";
            newDeleteButton.addEventListener("click", function () {
                deleteTodo(todo);
            });
            newElement.appendChild(newDeleteButton);
        }
    }

}

setInterval(updateTodoList, 1000);

let deleteTodo = async function (index) {
    todoList.splice(index, 1);
    await saveToJSON();
}

let addTodo = async function () {
    let inputTitle = document.getElementById("inputTitle");
    let inputDescription = document.getElementById("inputDescription");
    let inputPlace = document.getElementById("inputPlace");
    let inputDate = document.getElementById("inputDate");

    let newTitle = inputTitle.value;
    let newDescription = inputDescription.value;
    let newPlace = inputPlace.value;
    let newDate = new Date(inputDate.value);

    let newTodo = {
        title: newTitle, description: newDescription, place: newPlace, category: '', dueDate: newDate
    };
    todoList.push(newTodo);
    // window.localStorage.setItem("todos", JSON.stringify(todoList));
    await saveToJSON();
}