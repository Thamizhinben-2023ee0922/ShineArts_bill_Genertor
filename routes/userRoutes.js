const express = require("express");
const r = express.Router();
const { getUsers, createUser, updateUser, deleteUser } = require("../controllers/userController");
const { protect, authorize } = require("../middleware/auth");

r.use(protect, authorize("admin"));
r.get("/",        getUsers);
r.post("/",       createUser);
r.put("/:id",     updateUser);
r.delete("/:id",  deleteUser);

module.exports = r;
