const express = require('express')
const app = express()
app.use(express.json())

const path = require('path')

const sqlite3 = require('sqlite3')
const {open} = require('sqlite')

const filepath = path.join(__dirname, 'covid19India.db')

let db = null

const connect_db = async () => {
  try {
    db = await open({
      filename: filepath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('SERVER IS RUNNING')
    })
  } catch (err) {
    console.log(`DB error ${err.message}`)
  }
}

// response format

const convertStateDbObjectToResponseObject = dbObject => {
  return {
    stateId: dbObject.state_id,
    stateName: dbObject.state_name,
    population: dbObject.population,
  }
}

connect_db()
// api 1
app.get('/states/', async (request, response) => {
  try {
    const dbquery = `
    SELECT * FROM 
    state
    `
    let array = await db.all(dbquery)
    // response.send(array);
    response.send(
      array.map(eachState => convertStateDbObjectToResponseObject(eachState)),
    )
  } catch (e) {
    console.log(`DB error ${e.message}`)
  }
})
// api 2
app.get('/states/:stateId/', async (request, response) => {
  const {stateId} = request.params
  const dbquery = `
      SELECT * FROM state 
      WHERE state_id = ${stateId}; 
  `
  const array = await db.get(dbquery)
  response.send(array)
})

const array_convert = object => {
  return {
    districtName: object.district_name,
    stateId: object.state_id,
    cases: object.cases,
    cured: object.cured,
    active: object.active,
    deaths: object.deaths,
  }
}

// api 3
app.post('/districts/', async (request, response) => {
  const {districtName, stateId, cases, cured, active, deaths} = request.body
  const dbquery = `
         INSERT INTO 
         district (district_name,state_id,cases,cured,active,deaths)
         VALUES (
          '${districtName}' , 
          ${stateId} , 
          ${cases}, 
          ${cured} , 
          ${active} , 
          ${deaths}
         )
    `
  await db.run(dbquery)
  response.send('District Successfully Added')
})
// api 4
app.get('/districts/:districtId/', async (request, response) => {
  const {districtId} = request.params
  const dbquery = `
   SELECT * FROM district
   WHERE district_id = ${districtId}
   `
  const array = await db.get(dbquery)
  response.send(array)
})
// api 5
app.delete('/districts/:districtId/', async (request, response) => {
  const {districtId} = request.params
  const dbquery = `
  DELETE FROM district
  WHERE district_id = ${districtId}
  `
  await db.run(dbquery)
  response.send('District Removed')
})

// api 6

app.put('/districts/:districtId/', async (request, response) => {
  const {districtId} = request.params
  const {districtName, stateId, cases, cured, active, deaths} = request.body
  const dbquery = `
    UPDATE  district 
    SET 
        district_name = '${districtName}' , 
        state_id = ${stateId}, 
        cases = ${cases} , 
        cured = ${cured} , 
        active = ${active} , 
        deaths = ${deaths}
     WHERE district_id = ${districtId} 
    `
  await db.run(dbquery)
  response.send('District Details Updated')
})

// api 7

app.get('/states/:stateId/stats/', async (request, response) => {
  const {stateId} = request.params
  const dbquery = `
     SELECT 
        SUM(cases) , 
        SUM(cured) , 
        SUM(active) , 
        SUM(deaths)
     FROM 
        district 
     WHERE state_id = ${stateId}; 
     `
  const stats = await db.get(dbquery)
  console.log(stats)

  response.send({
    totalCases: stats['SUM(cases)'],
    totalCured: stats['SUM(cured)'],
    totalActive: stats['SUM(active)'],
    totalDeaths: stats['SUM(deaths)'],
  })
})

// api 8

app.get('/districts/:districtId/details/', async (request, response) => {
  const {districtId} = request.params
  const dbquery = `
      SELECT state.state_name 
      FROM
        state INNER JOIN district 
        ON state.state_id = district.state_id 
      WHERE district.district_id = ${districtId}
    `
  let array = await db.get(dbquery)
  console.log(array)
  response.send({
    stateName: array['state_name'],
  })
})

module.exports = app
