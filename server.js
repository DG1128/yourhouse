// FINAL UPDATED server.js using db.js (mysql2 + dotenv)

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");

// ✔ Use shared DB connection
const db = require("./db");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));


// ---------------- STORAGE FOR MEDIA ----------------
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "uploads/");
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });



// ---------------- STEP 1 ----------------
app.post("/save-step1", (req, res) => {
    const { listing_id, property_title, description, property_type, bedrooms, bathrooms, total_area } = req.body;

    const sql = `INSERT INTO step1 (listing_id, property_title, description, property_type, bedrooms, bathrooms, total_area)
                 VALUES (?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                 property_title = VALUES(property_title),
                 description = VALUES(description),
                 property_type = VALUES(property_type),
                 bedrooms = VALUES(bedrooms),
                 bathrooms = VALUES(bathrooms),
                 total_area = VALUES(total_area)`;

    db.query(sql, [listing_id, property_title, description, property_type, bedrooms, bathrooms, total_area], (err) => {
        if (err) return res.json({ status: "error", error: err });
        res.json({ status: "success" });
    });
});



// ---------------- STEP 2 ----------------
app.post("/add-step2", (req, res) => {
    const {
        listing_id, wifi, tv, ac, heating, washer, dryer,
        refrigerator, stove, microwave, coffee_maker, dishwasher,
        smoke_alarm, co_alarm, first_aid, fire_extinguisher,
        unique_features, special_notes
    } = req.body;

    const sql = `
        INSERT INTO step2 
        (listing_id, wifi, tv, ac, heating, washer, dryer,
         refrigerator, stove, microwave, coffee_maker, dishwasher,
         smoke_alarm, co_alarm, first_aid, fire_extinguisher,
         unique_features, special_notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            wifi=VALUES(wifi),
            tv=VALUES(tv),
            ac=VALUES(ac),
            heating=VALUES(heating),
            washer=VALUES(washer),
            dryer=VALUES(dryer),
            refrigerator=VALUES(refrigerator),
            stove=VALUES(stove),
            microwave=VALUES(microwave),
            coffee_maker=VALUES(coffee_maker),
            dishwasher=VALUES(dishwasher),
            smoke_alarm=VALUES(smoke_alarm),
            co_alarm=VALUES(co_alarm),
            first_aid=VALUES(first_aid),
            fire_extinguisher=VALUES(fire_extinguisher),
            unique_features=VALUES(unique_features),
            special_notes=VALUES(special_notes)
    `;

    db.query(sql, [
        listing_id, wifi, tv, ac, heating, washer, dryer,
        refrigerator, stove, microwave, coffee_maker, dishwasher,
        smoke_alarm, co_alarm, first_aid, fire_extinguisher,
        unique_features, special_notes
    ], (err) => {
        if (err) {
            console.log("STEP2 ERROR:", err);
            return res.json({ status: "error", error: err });
        }
        res.json({ status: "success" });
    });
});




// ---------------- STEP 3 ----------------
app.post("/add-step3", (req, res) => {
    const { listing_id, price, city, area } = req.body;

    const sql = `
        INSERT INTO step3 (listing_id, price, city, area)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            price = VALUES(price),
            city = VALUES(city),
            area = VALUES(area)
    `;

    db.query(sql, [listing_id, price, city, area], (err) => {
        if (err) {
            console.log("STEP 3 ERROR:", err);
            return res.json({ status: "error", error: err });
        }
        res.json({ status: "success" });
    });
});




// ---------------- UPLOAD MEDIA ----------------
app.post("/upload-media", upload.fields([
    { name: "image1" },
    { name: "image2" },
    { name: "image3" },
    { name: "image4" },
    { name: "video" }
]), (req, res) => {

    const listing_id = req.body.listing_id;

    const image1 = req.files["image1"] ? req.files["image1"][0].filename : null;
    const image2 = req.files["image2"] ? req.files["image2"][0].filename : null;
    const image3 = req.files["image3"] ? req.files["image3"][0].filename : null;
    const image4 = req.files["image4"] ? req.files["image4"][0].filename : null;
    const video  = req.files["video"]  ? req.files["video"][0].filename  : null;

    const sql = `
        INSERT INTO upload (listing_id, image1, image2, image3, image4, video)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            image1 = VALUES(image1),
            image2 = VALUES(image2),
            image3 = VALUES(image3),
            image4 = VALUES(image4),
            video  = VALUES(video)
    `;

    db.query(sql, [listing_id, image1, image2, image3, image4, video], (err) => {
        if (err) return res.json({ status: "error", error: err });
        return res.json({ status: "success", message: "Media saved successfully!" });
    });
});



// ---------------- CREATE LISTING (Placed after UPLOAD as requested) ----------------
app.get("/create-listing", (req, res) => {

    const listing_id = Date.now().toString();

    const sql1 = "INSERT INTO step1 (listing_id) VALUES (?)";
    const sql2 = "INSERT INTO step2 (listing_id) VALUES (?)";
    const sql3 = "INSERT INTO step3 (listing_id) VALUES (?)";
    const sql4 = "INSERT INTO upload (listing_id) VALUES (?)";

    db.query(sql1, [listing_id], () => {
        db.query(sql2, [listing_id], () => {
            db.query(sql3, [listing_id], () => {
                db.query(sql4, [listing_id], () => {
                    return res.json({
                        status: "success",
                        listing_id
                    });
                });
            });
        });
    });
});



// ---------------- PUBLISH FINAL (STEP 4) — FIXED BROKEN PART ONLY ----------------
app.post("/publish-final", (req, res) => {
    const { listing_id } = req.body;

    const sql = `
        INSERT INTO step4 (
            listing_id, property_title, description, property_type, bedrooms, bathrooms, total_area,
            amenities, special_notes, price, city, area, image1, image2, image3, image4, video
        )
        SELECT
            s1.listing_id,
            s1.property_title, s1.description, s1.property_type,
            s1.bedrooms, s1.bathrooms, s1.total_area,
            CONCAT_WS(',',
                IF(s2.wifi=1,'wifi',NULL), IF(s2.tv=1,'tv',NULL), IF(s2.ac=1,'ac',NULL),
                IF(s2.heating=1,'heating',NULL), IF(s2.washer=1,'washer',NULL),
                IF(s2.dryer=1,'dryer',NULL), IF(s2.refrigerator=1,'refrigerator',NULL),
                IF(s2.stove=1,'stove',NULL), IF(s2.microwave=1,'microwave',NULL),
                IF(s2.coffee_maker=1,'coffee_maker',NULL), IF(s2.dishwasher=1,'dishwasher',NULL),
                IF(s2.smoke_alarm=1,'smoke_alarm',NULL), IF(s2.co_alarm=1,'co_alarm',NULL),
                IF(s2.first_aid=1,'first_aid',NULL), IF(s2.fire_extinguisher=1,'fire_extinguisher',NULL)
            ),
            s2.special_notes,
            s3.price, s3.city, s3.area,
            u.image1, u.image2, u.image3, u.image4, u.video
        FROM step1 s1
        JOIN step2 s2 ON s1.listing_id = s2.listing_id
        JOIN step3 s3 ON s1.listing_id = s3.listing_id
        JOIN upload u ON s1.listing_id = u.listing_id
        WHERE s1.listing_id = ?
    `;

    db.query(sql, [listing_id], (err) => {
        if (err) return res.json({ status: "error", error: err });
        res.json({ status: "success", message: "Listing Published Successfully!" });
    });
});




// ---------------- GET ALL PUBLISHED LISTINGS ----------------
app.get("/get-all-listings", (req, res) => {
    db.query("SELECT * FROM step4 ORDER BY id DESC", (err, rows) => {
        if (err) return res.json({ status: "error", error: err });
        res.json({ status: "success", data: rows });
    });
});



// ---------------- GET FINAL LISTING (Single) ----------------
app.get("/get-final-listing/:id", (req, res) => {
    const listing_id = req.params.id;

    db.query("SELECT * FROM step4 WHERE listing_id = ? LIMIT 1", [listing_id], (err, rows) => {
        if (err) return res.json({ status: "error", error: err });
        if (rows.length === 0) return res.json({ status: "error", message: "Listing not found" });

        res.json({ status: "success", data: rows[0] });
    });
});



// ---------------- GET LISTING WITH ALL STEPS ----------------
app.get("/get-listing/:id", (req, res) => {
    const listing_id = req.params.id;

    let output = { step1: {}, step2: {}, step3: {}, media: {} };

    db.query("SELECT * FROM step1 WHERE listing_id = ?", [listing_id], (e1, r1) => {
        if (!e1 && r1.length > 0) output.step1 = r1[0];

        db.query("SELECT * FROM step2 WHERE listing_id = ?", [listing_id], (e2, r2) => {
            if (!e2 && r2.length > 0) output.step2 = r2[0];

            db.query("SELECT * FROM step3 WHERE listing_id = ?", [listing_id], (e3, r3) => {
                if (!e3 && r3.length > 0) output.step3 = r3[0];

                db.query("SELECT * FROM upload WHERE listing_id = ?", [listing_id], (e4, r4) => {
                    if (!e4 && r4.length > 0) output.media = r4[0];

                    return res.json({ status: "success", data: output });
                });
            });
        });
    });
});



// ---------------- GET MOST RECENT LISTING ----------------
app.get("/get-latest-listing", (req, res) => {

    const query = "SELECT listing_id FROM step1 ORDER BY id DESC LIMIT 1";

    db.query(query, (err, rows) => {
        if (err) return res.json({ status: "error", error: err });

        if (rows.length === 0) {
            return res.json({ status: "error", message: "No listings found" });
        }

        const listing_id = rows[0].listing_id;

        let output = { step1: {}, step2: {}, step3: {}, media: {} };

        db.query("SELECT * FROM step1 WHERE listing_id = ?", [listing_id], (e1, r1) => {
            if (!e1 && r1.length > 0) output.step1 = r1[0];

            db.query("SELECT * FROM step2 WHERE listing_id = ?", [listing_id], (e2, r2) => {
                if (!e2 && r2.length > 0) output.step2 = r2[0];

                db.query("SELECT * FROM step3 WHERE listing_id = ?", [listing_id], (e3, r3) => {
                    if (!e3 && r3.length > 0) output.step3 = r3[0];

                    db.query("SELECT * FROM upload WHERE listing_id = ?", [listing_id], (e4, r4) => {
                        if (!e4 && r4.length > 0) output.media = r4[0];

                        return res.json({
                            status: "success",
                            listing_id,
                            data: output
                        });
                    });
                });
            });
        });
    });
});




// ---------------- SEARCH LISTINGS ----------------
app.get("/search", (req, res) => {
    const q = req.query.q || "";
    const like = `%${q}%`;

    const sql = `
        SELECT * FROM step4
        WHERE city LIKE ? 
        OR area LIKE ?
        OR price LIKE ?
        ORDER BY id DESC
    `;

    db.query(sql, [like, like, like], (err, rows) => {
        if (err) return res.json({ status: "error", error: err });
        res.json({ status: "success", data: rows });
    });
});



// ---------------- START SERVER ----------------
app.listen(process.env.PORT || 8080, () => {
    console.log("Server running on port", process.env.PORT || 8080);
});
