const express = require('express')
const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const app = express()
const bcrypt = require('bcrypt')
app.use(express.json())
module.exports = app

let db = null
let dbPath = path.join(__dirname, 'userData.db')
const intializeDBAndServer = async (request, response) => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, (request, response) => {
      console.log('Server Running At https://localhost:3000')
    })
  } catch (e) {
    console.log(`DB Error ${e.message}`)
  }
}
intializeDBAndServer()

//API 1
app.post('/register', async (request, response) => {
  let {username, name, password, gender, location} = request.body //Destructuring the data from the API call
  let hashedPassword = await bcrypt.hash(password, 10) //Hashing the given password
  let checkTheUsername = `
            SELECT *
            FROM user
            WHERE username = '${username}';`
  let userData = await db.get(checkTheUsername) //Getting the user details from the database
  if (userData === undefined) {
    //checks the condition if user is already registered or not in the database
    /*If userData is not present in the database then this condition executes*/
    let postNewUserQuery = `
            INSERT INTO
            user (username,name,password,gender,location)
            VALUES (
                '${username}',
                '${name}',
                '${hashedPassword}',
                '${gender}',
                '${location}'
            );`
    if (password.length < 5) {
      //checking the length of the password
      response.status(400)
      response.send('Password is too short')
    } else {
      /*If password length is greater than 5 then this block will execute*/

      let newUserDetails = await db.run(postNewUserQuery) //Updating data to the database
      response.status(200)
      response.send('User created successfully')
    }
  } else {
    /*If the userData is already registered in the database then this block will execute*/
    response.status(400)
    response.send('User already exists')
  }
})

//login API 2
app.post('/login', async (request, response) => {
  let {username, password} = request.body
  console.log(password)
  let hashedPassword = await bcrypt.hash(password, 10)
  let selectedUserQuery = `
  SELECT * FROM user WHERE username='${username}';`
  let dbUser = await db.run(selectedUserQuery)
  if (dbUser === undefined) {
    response.status(400)
    response.send('Invalid User')
  } else {
    let hashedPassword = await bcrypt.hash(password, 10)
    console.log(hashedPassword)
    const isPasswordMatched = await bcrypt.compare(
      password,
      dbUser.password,
    )
    console.log(password)
    if (isPasswordMatched === true) {
      response.send('Login success!')
      if (password.length < 5) {
        response.status(400)
        response.send('Password is Too short')
      }
    } else {
      response.status(400)
      response.send('Invalid password')
    }
  }
})

//API 3
app.put('/change-password', async (request, response) => {
  const {username, oldPassword, newPassword} = request.body
  const checkUserQuery = `SELECT * FROM user WHERE username='${username}';`
  const dbUser = await db.run(checkUserQuery)
  if (dbUser === undefined) {
    //user not registered
    response.status(400)
    response.send('User not registered')
  } else {
    let isValidPasssword = await bcrypt.compare(oldPassword, dbUser.password)
    if (isValidPasssword === true) {
      //check lengthofnewpassword
      const newPasswordLength = newPassword.length
      if (newPasswordLength < 5) {
        response.status(400)
        response.send('Password is too short')
      } else {
        //update password
        let encryptedPassword = await bcrypt.hash(newPassword, 10)
        const updatedPassword = `
     UPDATE user
     SET password='${encryptedPassword}';
     WHERE username='${username}';
     `
        await db.run(updatedPassword)
        response.send('Password updated')
      }
    } else {
      response.status(400)
      response.send('Invalid current password')
    }
  }
})
