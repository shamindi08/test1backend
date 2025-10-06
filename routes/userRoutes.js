const express = require('express')
const {registerUser, loginUser,getUserProfile,getAllUsers,updateUser} = require('../controllers/userController')

const router = express.Router();

router.post('/regUser',registerUser);
router.post('/loginUser',loginUser);
router.get('/getUserbyId/:id', getUserProfile);
router.get('/getAllUsers', getAllUsers);
router.put('/updateUser/:id', updateUser); // Assuming you want to update user profile
     
module.exports = router;