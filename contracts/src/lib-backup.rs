use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, Symbol, Vec, Map, symbol_short};

// Contract data keys (max 9 characters)
const CAMPAIGN: Symbol = symbol_short!("CAMPAIGN");
const DONATIONS: Symbol = symbol_short!("DONATION");
const DONORS: Symbol = symbol_short!("DONOR");

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Campaign {
    pub title: String,
    pub description: String,
    pub creator: Address,
    pub target_amount: i128,
    pub current_amount: i128,
    pub deadline: u64,
    pub is_active: bool,
    pub is_successful: bool,
    pub funds_withdrawn: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Donation {
    pub donor: Address,
    pub amount: i128,
    pub timestamp: u64,
    pub transaction_hash: String,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DonorInfo {
    pub donor: Address,
    pub total_donated: i128,
    pub donation_count: u32,
    pub first_donation: u64,
    pub last_donation: u64,
}

#[contract]
pub struct CrowdfundingContract;

#[contractimpl]
impl CrowdfundingContract {
    /// Initialize a new crowdfunding campaign
    pub fn initialize(
        env: Env,
        title: String,
        description: String,
        creator: Address,
        target_amount: i128,
        deadline: u64,
    ) {
        // Verify creator is authorized
        creator.require_auth();
        
        // Validate inputs
        if target_amount <= 0 {
            env.panic_with_error_str("Target amount must be positive");
        }
        
        if deadline <= env.ledger().timestamp() {
            env.panic_with_error_str("Deadline must be in the future");
        }

        // Create campaign
        let campaign = Campaign {
            title,
            description,
            creator: creator.clone(),
            target_amount,
            current_amount: 0,
            deadline,
            is_active: true,
            is_successful: false,
            funds_withdrawn: false,
        };
        env.storage().instance().set(&CAMPAIGN, &campaign);

        // Initialize empty collections
        env.storage().instance().set(&DONATIONS, &Vec::<Donation>::new(env));
        env.storage().instance().set(&DONORS, &Map::<Address, DonorInfo>::new(env));
    }

    /// Donate to the campaign
    pub fn donate(env: Env, donor: Address, amount: i128, transaction_hash: String) {
        // Verify donor is authorized
        donor.require_auth();

        // Get campaign
        let mut campaign: Campaign = env.storage().instance().get(&CAMPAIGN).unwrap();
        
        // Validate campaign is active
        if !campaign.is_active {
            env.panic_with_error_str("Campaign is not active");
        }

        // Validate deadline
        if env.ledger().timestamp() > campaign.deadline {
            env.panic_with_error_str("Campaign deadline has passed");
        }

        // Validate donation amount
        if amount <= 0 {
            env.panic_with_error_str("Donation amount must be positive");
        }

        // Record donation
        let donation = Donation {
            donor: donor.clone(),
            amount,
            timestamp: env.ledger().timestamp(),
            transaction_hash: transaction_hash.clone(),
        };

        let mut donations: Vec<Donation> = env.storage().instance().get(&DONATIONS).unwrap();
        donations.push_back(donation.clone());
        env.storage().instance().set(&DONATIONS, &donations);

        // Update donor info
        let mut donors: Map<Address, DonorInfo> = env.storage().instance().get(&DONORS).unwrap();
        let donor_info = donors.get(donor.clone()).unwrap_or(DonorInfo {
            donor: donor.clone(),
            total_donated: 0,
            donation_count: 0,
            first_donation: env.ledger().timestamp(),
            last_donation: 0,
        });

        let updated_donor_info = DonorInfo {
            total_donated: donor_info.total_donated + amount,
            donation_count: donor_info.donation_count + 1,
            first_donation: donor_info.first_donation,
            last_donation: env.ledger().timestamp(),
            ..donor_info
        };
        donors.set(donor.clone(), updated_donor_info);
        env.storage().instance().set(&DONORS, &donors);

        // Update campaign
        campaign.current_amount += amount;
        
        // Check if campaign reached target
        if campaign.current_amount >= campaign.target_amount {
            campaign.is_successful = true;
            campaign.is_active = false;
        }

        env.storage().instance().set(&CAMPAIGN, &campaign);
    }

    /// Withdraw funds (only creator, only if successful)
    pub fn withdraw_funds(env: Env) {
        let campaign: Campaign = env.storage().instance().get(&CAMPAIGN).unwrap();
        
        // Verify creator is authorized
        campaign.creator.require_auth();

        // Validate campaign is successful and funds not withdrawn
        if !campaign.is_successful {
            env.panic_with_error_str("Campaign was not successful");
        }

        if campaign.funds_withdrawn {
            env.panic_with_error_str("Funds have already been withdrawn");
        }

        // Update campaign
        let mut updated_campaign = campaign;
        updated_campaign.funds_withdrawn = true;
        env.storage().instance().set(&CAMPAIGN, &updated_campaign);
    }

    /// Get campaign information
    pub fn get_campaign(env: Env) -> Campaign {
        env.storage().instance().get(&CAMPAIGN).unwrap()
    }

    /// Get all donations
    pub fn get_donations(env: Env) -> Vec<Donation> {
        env.storage().instance().get(&DONATIONS).unwrap()
    }

    /// Get donor information
    pub fn get_donor_info(env: Env, donor: Address) -> Option<DonorInfo> {
        let donors: Map<Address, DonorInfo> = env.storage().instance().get(&DONORS).unwrap();
        donors.get(donor)
    }

    /// Get all donors
    pub fn get_all_donors(env: Env) -> Map<Address, DonorInfo> {
        env.storage().instance().get(&DONORS).unwrap()
    }

    /// Get campaign statistics
    pub fn get_statistics(env: Env) -> (i128, u32, u64) {
        let campaign: Campaign = env.storage().instance().get(&CAMPAIGN).unwrap();
        let donations: Vec<Donation> = env.storage().instance().get(&DONATIONS).unwrap();
        let donors: Map<Address, DonorInfo> = env.storage().instance().get(&DONORS).unwrap();

        (campaign.current_amount, donations.len() as u32, donors.len() as u32)
    }
}
