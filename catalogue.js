export const models={awd:"Rally AWD",compact:"Mistral 16",coupe:"Vector GT",sedan:"Boreal RS",cross:"Apex XR"}
const params=new URLSearchParams(globalThis.location?.search)
function selected(){
 if(params.has("benchmark"))return "awd"
 if(typeof document==="undefined")return typeof process!=="undefined"&&process.env.CAR
 if(params.has("car"))return params.get("car")
 try{return localStorage.feuerCar}catch{return "awd"}
}
const id=selected()
export const carId=Object.hasOwn(models,id)?id:"awd"
export const model=models[carId]
export const stretch=({awd:0,compact:-.105,coupe:-.325,sedan:.085,cross:.045})[carId]

// SI dimensions from the shared front bulkhead. Local +Z points aft.
export const [mass,overhang,cgZ,cgY]={
  awd:[1120,0,0,0],compact:[1020,-.115,.195,-.035],
  // Short wedge keeps a forward static load (~58%) despite the rear axle shift.
  coupe:[1220,.09,-.22,-.052],sedan:[1250,.20,-.045,-.049],
  cross:[1270,.135,-.07,-.027]
}[carId]
export const tail=overhang+stretch, rearAxle=1.39+stretch, span=2.55+stretch
