import { validationResult } from 'express-validator';
import { findUserByEmail, verifyPassword } from '../../models/forms/login.js';

const showLoginForm = (req, res) => {
    res.render('forms/login/form', {
        title: "Stud Login"
    })
};

const processLogin = async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        // errors.array().forEach(error => {
        //     req.flash('error', error.msg);
        // });
        return res.redirect('/login');
    }

    const { email, password } = req.body;

    try {
        const user = await findUserByEmail(email);
        if (!user){
            // req.flash('error', 'Invalid email or password');
            return res.redirect('/login');
        }
        const verifiedPassword = await verifyPassword(password, user.password_hash);
        if (!verifiedPassword) {
            // req.flash('error', 'Invalid email or password');
            return res.redirect('/login');
        }

        req.session.userId = user.id;
        // Ensure the session is written before the redirect is followed.
        req.session.save((error) => {
            if (error) {
                console.error('Error saving login session:', error);
                return res.redirect('/login');
            }
            // req.flash('success', "Welcome home Master Bruce!");
            res.redirect('/');
        });
    } catch (error) {
        // Model functions do not catch errors, so handle them here
        console.error('Error authenticating user:', error);
        // req.flash('error', 'Unable to login. Please try again later');
        res.redirect('/login');
    }
};

export { showLoginForm, processLogin };