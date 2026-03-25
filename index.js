const express = require("express");
const path = require("path");
require("dotenv").config();
const ticketRoutes = require("./routes/ticketRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use("/", ticketRoutes);

app.listen(PORT, () => {
	console.log(`Server is running on port ${PORT}`);
});
