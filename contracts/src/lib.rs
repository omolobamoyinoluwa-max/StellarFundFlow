#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, Symbol, Vec, Map, symbol_short};

// Contract data keys
const COUNTER: Symbol = symbol_short!("COUNTER");
const OWNER: Symbol = symbol_short!("OWNER");

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Data {
    pub value: i128,
    pub updated: u64,
    pub owner: Address,
}

#[contract]
pub struct CrowdfundingContract;

#[contractimpl]
impl CrowdfundingContract {
    pub fn initialize(env: Env, owner: Address, initial_value: i128) {
        if env.storage().instance().has(&COUNTER) {
            env.panic_with_error_str("Already initialized");
        }
        
        let data = Data {
            value: initial_value,
            updated: env.ledger().timestamp(),
            owner: owner.clone(),
        };
        env.storage().instance().set(&COUNTER, &data);
        env.storage().instance().set(&OWNER, &owner);
    }

    pub fn increment(env: Env, caller: Address, amount: i128) -> i128 {
        let owner: Address = env.storage().instance().get(&OWNER).unwrap();
        if caller != owner {
            env.panic_with_error_str("Unauthorized");
        }
        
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

    pub fn donate(env: Env, donor: Address, amount: i128) -> i128 {
        if amount <= 0 {
            env.panic_with_error_str("Amount must be positive");
        }
        
        let mut data: Data = env.storage().instance().get(&COUNTER).unwrap();
        data.value += amount;
        data.updated = env.ledger().timestamp();
        env.storage().instance().set(&COUNTER, &data);
        data.value
    }
}
