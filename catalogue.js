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
export const compact=carId==="compact"
export const model=models[carId]
export const stretch=({awd:0,compact:-.105,coupe:-.025,sedan:.085,cross:.045})[carId]
