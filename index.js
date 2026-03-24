const express = require("express");
const app = express();
const cors=require('cors');
const dotenv=require("dotenv");

dotenv.config();
app.use(express.json());
app.use(cors('http://localhost:3000'));
app.use("/uploads", require("express").static("uploads"));

app.use("/api/companies",require("./routes/companyRoutes"));
app.use("/api/clients",require("./routes/clientRoutes"));
app.use("/api/products",require("./routes/productRoutes"));
app.use("/api/invoices",require("./routes/invoiceRoutes"));
app.use("/api/invoiceitems",require("./routes/invoiceItemsRoutes"));
app.use("/api/payments",require("./routes/paymentRoutes"));
app.use("/api", require("./routes/userRoutes"));
app.use("/api/discounts", require("./routes/discountRoutes"));

app.listen(5000,()=>{
 console.log("Server running on port 5000");
});