use keyring::Entry;
use std::error::Error;

const SERVICE_NAME: &str = "MongoDBManager";

pub fn store_password(connection_id: &str, password: &str) -> Result<(), Box<dyn Error>> {
    let entry = Entry::new(SERVICE_NAME, connection_id)?;
    entry.set_password(password)?;
    Ok(())
}

pub fn get_password(connection_id: &str) -> Result<String, Box<dyn Error>> {
    let entry = Entry::new(SERVICE_NAME, connection_id)?;
    let password = entry.get_password()?;
    Ok(password)
}

pub fn delete_password(connection_id: &str) -> Result<(), Box<dyn Error>> {
    let entry = Entry::new(SERVICE_NAME, connection_id)?;
    entry.delete_password()?;
    Ok(())
}
