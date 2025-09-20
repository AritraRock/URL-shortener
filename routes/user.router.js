import express from "express"
import db from "../db/index.js"
import {usersTable} from "../models/index.js"
import { signupPostRequestBodySchema, loginPostRequestBodySchema } from "../validations/request.validation.js"
import { hashPassWordWithSalt } from "../utils/hash.js"
import { getUserByEmail } from "../services/user.service.js"
import jwt from "jsonwebtoken"

import { createUserToken } from "../utils/token.js"
const router = express.Router()

router.post('/signup', async (req,res)=>{
    try {
        const validationResult = await signupPostRequestBodySchema.safeParseAsync(req.body)
        if(validationResult.error){
            return res.status(400).json({success:false,error:validationResult.error.message});
        }
        const {firstname, lastname, email, password} = validationResult.data
    
        const existingUser= await getUserByEmail(email)
        if(existingUser) return res.status(400).json({success:false,error:`User with email ${email} already exists`});
    
        const {salt,password:hashedPassword}=hashPassWordWithSalt(password)
    
        const [user] = await db
            .insert(usersTable)
            .values({
                email,
                firstname,
                lastname,
                salt,
                password:hashedPassword
            }).returning({id: usersTable.id})
    
        return res.status(201).json({success:true,message:`User with email ${email} successfully registered`, data:user});
    } catch (error) {
        return res.status(500).json({success:false,error:`Error while registering user: ${error}`});
    }
})

router.post('/login', async (req,res)=>{
    try {
        const validationResult = await loginPostRequestBodySchema.safeParseAsync(req.body)
        if(validationResult.error){
            return res.status(400).json({success:false,error:validationResult.error.message});
        }
        const {email, password} = validationResult.data;
    
        const user= await getUserByEmail(email)
        if(!user) return res.status(404).json({success:false,error:`User with email ${email} doesn't exists`});
    
        const {password:hashedPassword}=hashPassWordWithSalt(password, user.salt)
    
        if(user.password != hashedPassword){
            return res.status(400).json({success:false,error:`Invalid Password`});
        }

        const token = await createUserToken({id: user.id});
        console.log(token)
        return res.status(200).json({success:true,message:`User with email ${email} successfully logged in`, data:token});
    } catch (error) {
        return res.status(500).json({success:false,error:`Error while logging in user: ${error}`});
    }
})

export default router