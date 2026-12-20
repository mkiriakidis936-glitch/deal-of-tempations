import {randomUUID,randomInt} from "node:crypto"
import {hotelEngine} from "../src/experience/hotel.js"
export const {hotelView,concierge,reception}=hotelEngine(randomUUID,randomInt)
