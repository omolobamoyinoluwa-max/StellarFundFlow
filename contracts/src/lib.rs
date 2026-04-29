#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, Symbol, Vec, Map, symbol_short};

// Contract data keys
const COUNTER: Symbol = symbol_short!("COUNTER");

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Data {
    pub value: i128,
    pub updated: u64,
}

#[contract]
pub struct SimpleContract;

#[contractimpl]
impl SimpleContract {
    pub fn initialize(env: Env, initial_value: i128) {
        if env.storage().instance().has(&COUNTER) {
            env.panic_with_error_str("Already initialized");
        }
        
        let data = Data {
            value: initial_value,
            updated: env.ledger().timestamp(),
        };
        env.storage().instance().set(&COUNTER, &data);
    }

    pub fn increment(env: Env, amount: i128) -> i128 {
        let mut data: Data = env.storage().instance().get(&COUNTER).unwrap();
        data.value += amount;
        data.updated = env.ledger().timestamp();
        env.storage().instance().set(&COUNTER, &data);
        data.value
    }

    pub fn get_value(env: Env) -> i128 {
        let data: Data = env.storage().instance().get(&COUNTER).unwrap();
        data.value
    }

    pub fn get_data(env: Env) -> Data {
        env.storage().instance().get(&COUNTER).unwrap()
    }
}
