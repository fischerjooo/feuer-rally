import {Rigid} from './rigid.js'
export function createCar(absEnabled=false, prepared=null){return new Rigid({finite:true,aligned:true,crush:true,rig:true,steering:true,power:true,lsd:true,discs:true,absEnabled,brushModel:true,micro:true,soil:true,relax:true,edges:true},null,prepared)}
