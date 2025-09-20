import express from "express"
import { shortenPostRequestBodySchema } from "../validations/request.validation.js";
import db from "../db/index.js"
import { urlsTable } from "../models/url.model.js";
import {nanoid} from "nanoid"
import { ensureAuthenticated } from "../middlewares/auth.middleware.js";
import { and, eq } from "drizzle-orm";
const router = express.Router()

router.post('/shorten', ensureAuthenticated, async function (req,res){
    const validationResult = await shortenPostRequestBodySchema.safeParseAsync(req.body);

    if (validationResult.error){
       return res.status(400).json({success: false, error:validationResult.error});
    }

    const {url, code} = validationResult.data;
    const shortCode = code ?? nanoid(6);
    const [result] = await db.insert(urlsTable).values({
        shortCode,
        targetURL: url,
        userId: req.user.id
    }).returning({
        id:urlsTable.id, 
        shortCode: urlsTable.shortCode, 
        targetURL: urlsTable.targetURL
    })

    return res.status(201).json({success: true, message:"Url shortened successfully", data:result });    
})

router.get('/codes', ensureAuthenticated, async function (req,res) {
    const codes = await db
        .select()
        .from(urlsTable)
        .where(eq(urlsTable.userId, req.user.id));
    
    return res.status(200).json({success:true, message:"All short urls fetched successfully", data: codes})
})

router.delete('/:id', ensureAuthenticated, async function (req,res) {
    const id = req.params.id;
    await db
        .delete(urlsTable)
        .where(and(
            eq(urlsTable.userId, req.user.id),
            eq(urlsTable.id, id)
        ));
    
    return res.status(200).json({success:true, message:"Deleted successfully"})
})

router.get('/:shortCode', async function (req,res){
    const code = req.params.shortCode;
    const [result] = await db.select({
        targetURL: urlsTable.targetURL

    }).from(urlsTable).where(eq(urlsTable.shortCode, code))
    if(!result) return res.status(404).json({success: false, error:"Invalid URL"});
    
    return res.redirect(result.targetURL);  

})

export default router;