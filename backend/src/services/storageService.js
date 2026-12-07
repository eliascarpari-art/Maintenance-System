
const { createClient } = require("@supabase/supabase-js");
const crypto = require("crypto");
const path = require("path");

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function uploadEquipmentPhoto(file) {
    const extension = path.extname(file.originalname).toLowerCase();

    const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];

    if (!allowedExtensions.includes(extension)) {
        throw new Error("Formato de imagem não permitido.");
    }

    const fileName = `${crypto.randomUUID()}${extension}`;

    const { error } = await supabase.storage
        .from("equipment-photos")
        .upload(fileName, file.buffer, {
            contentType: file.mimetype,
            upsert: false
        });

    if (error) {
        throw error;
    }

    const { data } = supabase.storage
        .from("equipment-photos")
        .getPublicUrl(fileName);

    return data.publicUrl;
}

module.exports = { uploadEquipmentPhoto };
