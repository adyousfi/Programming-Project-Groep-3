import { ROLES } from "../userModel/user.js";
import { sequelize } from "../dbConnection.js";
import createUserMail from "../../mailBot/sendMail/userCreate.js";
import createActivationMail from "../../mailBot/sendMail/activeUser.js";
import User from "../userModel/user.js";
import Docent from "../userModel/docent.js";
import Stagecommisie from "../userModel/stagecommisie.js";
import Admin from "../userModel/admin.js";
import Student from "../userModel/student.js";
import Stagementor from "../userModel/stagementor.js";
import Stage from "../objectModel/stage.js";
import { generateToken, verifyToken } from "../../backend/auth/authMiddleware.js";
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const createUser = async (req, res, next) => {
    const { first_name, last_name, email, role, phone, password } = req.body;

    try {
        let hashedPassword = null;
        if (password && password.trim() !== '') {
            hashedPassword = await bcrypt.hash(password, 10);
        }

        const setupToken = uuidv4();
        const user = await User.create({
            first_name: first_name,
            last_name: last_name,
            email: email,
            password: hashedPassword,
            role: role,
            phone: phone || "no phone",
            reset_token: setupToken,
            reset_token_expires: new Date(Date.now() + 24 * 60 * 60 * 1000)
        });
        switch (role.toLowerCase()) {
        case 'student':
            await Student.create({ user_id: user.user_id });
            break;
        case 'stagementor':
            await Stagementor.create({ user_id: user.user_id });
            break;
        case 'admin':
            await Admin.create({ user_id: user.user_id });
            break;
        case 'stagecommisie':
            await Stagecommisie.create({ user_id: user.user_id });
            break;
        case 'docent':
            await Docent.create({ user_id: user.user_id });
            break;
        default:
            console.log(`No sub-profile table created for role: ${role}`);
    }
        const mailSent = await createUserMail(email, first_name, setupToken, role);
        return res.status(200).json({
            msg: mailSent ? "User created successfully" : "Gebruiker aangemaakt, maar de e-mail kon niet worden verzonden.",
            mailSent,
            data: await User.findByPk(user.user_id) // B3.2 without the secret fields
        });
    } catch (error) {
        console.error("Error creating user: ", error);
        return res.status(500).json({
            msg: "something went wrong while creating user"
        });
    }
};

const selectUser = async (req, res, next) => {
    try {
        const users = await User.findAll();
        return res.status(200).json({
            msg: "Users selected successfully",
            data: users
        });
    } catch (error) {
        console.error("Error selecting users: ", error);
        return res.status(500).json({
            msg: "something went wrong while selecting user"
        });
    } 
};

const updateUser = async (req, res, next) => {
    const { id } = req.params;
    const { first_name, last_name, email, password, role, phone } = req.body;

    try {
        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({ msg: "Gebruiker niet gevonden" });
        }

        const updateData = { first_name, last_name, email, role, phone };
        if (password && password.trim() !== '') {
            updateData.password = await bcrypt.hash(password, 10);
        }
        if (req.body.is_active !== undefined) {
            updateData.is_active = req.body.is_active;
        }

        await user.update(updateData);

        return res.status(200).json({
            msg: "Gebruiker succesvol bijgewerkt",
            data: await User.findByPk(id) // B3.2 without the secret fields
        });
    } catch (error) {
        console.error("Error updating user: ", error);
        return res.status(500).json({
            msg: "Er is iets misgegaan bij het bijwerken van de gebruiker"
        });
    }
};

const deleteUser = async (req, res, next) => {
    const { id } = req.params;

    try {
        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({ msg: "Gebruiker niet gevonden" });
        }

        switch (user.role) {
            case ROLES.STUDENT:
                await Stage.update({ student_id: null }, { where: { student_id: user.user_id } });
                await Student.destroy({ where: { user_id: user.user_id } });
                break;
            case ROLES.STAGEMENTOR:
                await Stage.update({ stagementor_id: null }, { where: { stagementor_id: user.user_id } });
                await Stagementor.destroy({ where: { user_id: user.user_id } });
                break;
            case ROLES.ADMIN:
                await Stage.update({ admin_id: null }, { where: { admin_id: user.user_id } });
                await Admin.destroy({ where: { user_id: user.user_id } });
                break;
            case ROLES.STAGECOMMISIE:
                await Stagecommisie.destroy({ where: { user_id: user.user_id } });
                break;
            case ROLES.DOCENT:
                await Stage.update({ docent_id: null }, { where: { docent_id: user.user_id } });
                await Docent.destroy({ where: { user_id: user.user_id } });
                break;
            default:
                console.log(`No sub-profile table to delete for role: ${user.role}`);
        }
        await user.destroy();
        return res.status(200).json({
            msg: "Gebruiker succesvol verwijderd"
        });
    } catch (error) {
        console.error("Error deleting user: ", error);
        return res.status(500).json({
            msg: "Er is iets misgegaan bij het verwijderen van de gebruiker"
        });
    }
};

const toggleUserActive = async (req, res, next) => {
    const { id } = req.params;
    try {
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ msg: 'Gebruiker niet gevonden' });
        await user.update({ is_active: !user.is_active });
        let mailSent;
        if(user.is_active){
            mailSent = await createActivationMail(user.email, user.first_name, user.role);
        }
        let msg = user.is_active ? 'Account geactiveerd' : 'Account gedeactiveerd';
        if (mailSent === false) msg += ', maar de e-mail kon niet worden verzonden.';
        return res.status(200).json({ msg, mailSent, is_active: user.is_active });
        
    } catch (error) {
        console.error('Error toggling user active:', error);
        return res.status(500).json({ msg: 'Er is iets misgegaan' });
    }
};

const loginUser = async (req, res, next) => {
    const { email, password } = req.body;
    try {
        // B3.2 Only the login needs the password hash
        const user = await User.scope('withSecrets').findOne({ where: { email } });
        if (!user || !user.password || !bcrypt.compareSync(password, user.password)) {
            return res.json({ success: false, message: 'Foute login' });
        }
        if (!user.is_active) {
            return res.json({ success: false, message: 'Je account is nog niet geactiveerd. Contacteer de administrator.' });
        }
        const token = generateToken(user);
        res.cookie('token', token, {
            httpOnly: true,
            maxAge: 1000 * 60 * 60,
            sameSite: 'lax',
            // C3.3 Secure defaults: only send the cookie over https in production
            secure: process.env.NODE_ENV === 'production',
        });

        res.json({
            success: true,
            message: 'Login succesvol',
            user: {
                user_id: user.user_id,
                first_name: user.first_name,
                last_name: user.last_name,
                role: user.role,
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false });
    }
};

const checkLogin = async (req, res, next) => {
    const token = req.cookies?.token;
    if (!token) {
        return res.json({ loggedIn: false });
    }
    try {
        const decoded = verifyToken(token);
        const user = await User.findByPk(decoded.user_id);
        if (!user) {
            return res.json({ loggedIn: false });
        }
        res.json({
            loggedIn: true,
            user: {
                user_id: user.user_id,
                email: user.email,
                first_name: user.first_name,
                last_name: user.last_name,
                role: user.role,
            }
        });
    } catch (err) {
        return res.json({ loggedIn: false });
    }
};

const logoutUser = (req, res, next) => {
    res.clearCookie('token');
    // C3.3 Same cookie settings as in loginUser
    res.cookie('token', '', { maxAge: 0, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
    res.json({ success: true });
};

const setPassword = async (req, res) => {
    const { token, password } = req.body;
    try {
        // B3.2 Only this function needs the reset token
        const user = await User.scope('withSecrets').findOne({ where: { reset_token: token } });
        if (!user || !user.reset_token_expires || user.reset_token_expires < new Date()) {
            return res.status(400).json({ success: false, message: 'Link is ongeldig of verlopen.' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        user.password = hashedPassword;
        user.reset_token = null;
        user.reset_token_expires = null;
        await user.save();
        
        return res.json({ 
            success: true, 
            message: 'Wachtwoord succesvol ingesteld.'
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Server fout' });
    }
};

export default { createUser, selectUser, updateUser, deleteUser, loginUser, checkLogin, logoutUser, toggleUserActive, setPassword };