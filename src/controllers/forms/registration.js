import bcrypt from "bcrypt";
import { emailExists, saveUser } from "../../models/forms/registration.js";
import { validationResult } from "express-validator";

const showRegistrationForm =  (req, res) => {
    res.render('forms/registration/form', {
        title: "Stud Registration"
    });
}

const processRegistration = async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()){
        // errors.array().forEach(error => {
        //     req.flash('error', error.msg);
        // })
        return res.redirect('/register');
    }
    const { name, email, password } = req.body;

    try {
        const emailCheck = await emailExists(email);
        
        if(emailCheck) {
            // req.flash('warning', 'Email already linked to an account');
            return res.redirect('/register');
        }
        // password gets hashed before making its way to the db
        const hashedPassword = await bcrypt.hash(password, 10);

        await saveUser(name, email, hashedPassword);

        // req.flash('success', 'Account successfully created');
        return res.redirect('/login');
    } catch (error) {
        console.error('Error saving user:', error);
        // req.flash('error', 'Unable to create account. Please try again later.');
        return res.redirect('/register');
    }
}

export { showRegistrationForm,processRegistration };